import { createClient, SupabaseClient } from "@supabase/supabase-js";

const LS_URL = "adedonha.supabase.url";
const LS_KEY = "adedonha.supabase.key";

export interface SbConfig {
  url: string;
  anonKey: string;
}

export function getStoredConfig(): SbConfig | null {
  try {
    const url = localStorage.getItem(LS_URL);
    const key = localStorage.getItem(LS_KEY);
    if (url && key) return { url, anonKey: key };
  } catch {
    /* sem storage */
  }
  return null;
}

export function getConfig(): SbConfig | null {
  // Padrão canônico do Vite: estas duas linhas são substituídas no build pelas
  // variáveis de ambiente (Vercel) — assim a config vale para TODO visitante.
  const envUrl = import.meta.env.VITE_SUPABASE_URL;
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (envUrl && envKey) {
    return { url: cleanSupabaseUrl(envUrl), anonKey: envKey.trim() };
  }
  // Fallback: configuração salva manualmente no navegador (modo "conectar").
  return getStoredConfig();
}

export function saveConfig(url: string, anonKey: string) {
  try {
    localStorage.setItem(LS_URL, cleanSupabaseUrl(url));
    localStorage.setItem(LS_KEY, anonKey.trim());
  } catch {
    /* sem storage */
  }
}

export function clearConfig() {
  try {
    localStorage.removeItem(LS_URL);
    localStorage.removeItem(LS_KEY);
  } catch {
    /* sem storage */
  }
}

export function isConfigured(): boolean {
  return !!getConfig();
}

let client: SupabaseClient | null = null;
let clientFor = "";

export function getSupabase(): SupabaseClient | null {
  const cfg = getConfig();
  if (!cfg) return null;
  const url = cleanSupabaseUrl(cfg.url); // corrige até config antiga salva com caminho extra
  const tag = `${url}|${cfg.anonKey}`;
  if (client && clientFor === tag) return client;
  try {
    client = createClient(url, cfg.anonKey, {
      auth: { persistSession: true, autoRefreshToken: true },
    });
    clientFor = tag;
    return client;
  } catch {
    return null;
  }
}

export function resetClient() {
  client = null;
  clientFor = "";
}

/* ---------- diagnóstico passo a passo ---------- */

/**
 * Transforma qualquer coisa que o usuário colou numa URL limpa de projeto:
 *  - "https://abcdef.supabase.co"                     → mantém
 *  - "https://abcdef.supabase.co/dashboard/..."       → corta para a origem
 *  - "https://supabase.com/dashboard/project/abcdef/" → converte para https://abcdef.supabase.co
 *  - "  https://abcdef.supabase.co/  "                → limpa espaços e barra final
 *  - "abcdef.supabase.co"                             → adiciona https://
 */
export function cleanSupabaseUrl(raw: string): string {
  let t = raw.trim().replace(/\s+/g, "");
  // URL do dashboard do supabase.com → extrai a referência do projeto
  const dash = t.match(/supabase\.com\/dashboard\/project\/([a-zA-Z0-9-]+)/);
  if (dash) return `https://${dash[1].toLowerCase()}.supabase.co`;
  if (t && !/^https?:\/\//i.test(t)) t = `https://${t}`;
  try {
    const u = new URL(t);
    if (/\.supabase\.co$/i.test(u.hostname)) {
      return `${u.protocol}//${u.hostname}`;
    }
    return `${u.protocol}//${u.host}${u.pathname.replace(/\/+$/, "")}`;
  } catch {
    return t.replace(/\/+$/, "");
  }
}

export function extractSupabaseUrl(raw: string): string {
  return cleanSupabaseUrl(raw);
}

/** true quando o que foi colado não era a URL limpa (avisamos que limpamos) */
export function urlWasDirty(raw: string): boolean {
  return cleanSupabaseUrl(raw) !== raw.trim().replace(/\s+/g, "");
}

export function jwtRole(key: string): string | null {
  try {
    const parts = key.trim().split(".");
    if (parts.length !== 3) return null;
    const b64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(b64)) as { role?: unknown };
    return typeof payload.role === "string" ? payload.role : null;
  } catch {
    return null;
  }
}

export type DiagStatus = "pending" | "running" | "ok" | "warn" | "fail";

export interface DiagStep {
  id: string;
  label: string;
  status: DiagStatus;
  detail?: string;
  hint?: string;
}

export interface DiagResult {
  ok: boolean;
  noTable: boolean;
  url: string;
  key: string;
  steps: DiagStep[];
}

async function fetchJson(
  urlStr: string,
  key: string,
  timeoutMs = 7000
): Promise<{ status: number; body: unknown }> {
  const ctrl = new AbortController();
  const t = window.setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(urlStr, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      signal: ctrl.signal,
    });
    let body: unknown = null;
    try {
      body = await res.json();
    } catch {
      /* resposta vazia */
    }
    return { status: res.status, body };
  } finally {
    window.clearTimeout(t);
  }
}

const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

export async function diagnoseConnection(
  rawUrl: string,
  rawKey: string,
  onSteps: (steps: DiagStep[]) => void
): Promise<DiagResult> {
  const url = extractSupabaseUrl(rawUrl);
  const key = rawKey.trim();
  const steps: DiagStep[] = [
    { id: "url", label: "URL do projeto", status: "pending" },
    { id: "key", label: "Chave anon", status: "pending" },
    { id: "online", label: "Projeto online", status: "pending" },
    { id: "auth", label: "Chave aceita pelo Auth", status: "pending" },
    { id: "table", label: "Tabela profiles criada", status: "pending" },
  ];
  const emit = () => onSteps(steps.map((s) => ({ ...s })));
  const set = (i: number, patch: Partial<DiagStep>) => {
    steps[i] = { ...steps[i], ...patch };
    emit();
  };

  let failed = false;
  let noTable = false;

  // 1 — URL
  set(0, { status: "running" });
  await wait(260);
  const wasDirty = urlWasDirty(rawUrl);
  if (/^https:\/\/[a-zA-Z0-9-]+\.supabase\.co$/.test(url)) {
    set(0, {
      status: "ok",
      detail: url,
      hint: wasDirty
        ? "Limpei o que você colou automaticamente — usei só a parte do projeto."
        : undefined,
    });
  } else if (url.startsWith("https://")) {
    set(0, {
      status: "warn",
      detail: url,
      hint: "Não parece o formato padrão (https://xxxx.supabase.co). Se for um domínio próprio, pode funcionar mesmo assim.",
    });
  } else {
    set(0, {
      status: "fail",
      detail: url || "(vazio)",
      hint: "Copie a “Project URL” em Project Settings → API. Ela termina em .supabase.co",
    });
    failed = true;
  }

  // 2 — chave
  if (!failed) {
    set(1, { status: "running" });
    await wait(260);
    const role = jwtRole(key);
    if (role === "anon") {
      set(1, { status: "ok", detail: "chave anon pública" });
    } else if (role === "service_role") {
      set(1, {
        status: "fail",
        detail: "chave service_role (secreta)",
        hint: "Essa é a chave SECRETA do servidor — não é ela! Copie a “anon public” em Project Settings → API.",
      });
      failed = true;
    } else {
      set(1, {
        status: "fail",
        detail: "formato não reconhecido",
        hint: "A chave começa com “eyJ” e é bem longa. Copie a “anon public” inteira, sem cortar.",
      });
      failed = true;
    }
  }

  // 3 — projeto online
  if (!failed) {
    set(2, { status: "running" });
    let ok = false;
    try {
      const r = await fetchJson(`${url}/auth/v1/health`, key);
      ok = r.status >= 200 && r.status < 300;
    } catch {
      ok = false;
    }
    if (ok) {
      set(2, { status: "ok", detail: "respondendo" });
    } else {
      set(2, {
        status: "fail",
        detail: "não respondeu",
        hint: "Confira se a URL é desse projeto mesmo. No plano grátis, projetos parados ficam pausados — abra o dashboard e clique em “Restore project”.",
      });
      failed = true;
    }
  }

  // 4 — chave aceita
  if (!failed) {
    set(3, { status: "running" });
    let ok = false;
    try {
      const r = await fetchJson(`${url}/auth/v1/settings`, key);
      ok = r.status >= 200 && r.status < 300;
    } catch {
      ok = false;
    }
    if (ok) {
      set(3, { status: "ok", detail: "autenticação liberada" });
    } else {
      set(3, {
        status: "fail",
        detail: "recusada",
        hint: "A URL e a chave precisam ser do MESMO projeto. Recopie a “anon public” em Project Settings → API.",
      });
      failed = true;
    }
  }

  // 5 — tabela profiles
  if (!failed) {
    set(4, { status: "running" });
    try {
      const r = await fetchJson(`${url}/rest/v1/profiles?select=id&limit=1`, key);
      const body = r.body as { code?: string; message?: string } | null;
      const code = body?.code ?? "";
      const msg = (body?.message ?? "").toLowerCase();
      if (r.status >= 200 && r.status < 300) {
        set(4, { status: "ok", detail: "tudo certo" });
      } else if (code === "PGRST205" || code === "42P01" || msg.includes("does not exist")) {
        set(4, {
          status: "fail",
          detail: "tabela não encontrada",
          hint: "O SQL ainda não foi rodado. Vá no SQL Editor do Supabase, cole o SQL daqui e clique em Run.",
        });
        noTable = true;
      } else {
        set(4, {
          status: "fail",
          detail: body?.message ?? `erro ${r.status}`,
          hint: "Rode o SQL novamente no SQL Editor — pode ser que alguma parte não tenha executado.",
        });
        noTable = true;
      }
    } catch {
      set(4, {
        status: "fail",
        detail: "sem resposta",
        hint: "Tente de novo em instantes.",
      });
    }
  }

  return { ok: !failed && !noTable, noTable, url, key, steps };
}
