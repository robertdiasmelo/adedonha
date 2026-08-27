/* Configuração do Supabase — módulo LEVE, sem dependência do supabase-js.
   Pode ser importado pelo bundle inicial sem custo. */

const LS_URL = "adedonha.supabase.url";
const LS_KEY = "adedonha.supabase.key";

export interface SbConfig {
  url: string;
  anonKey: string;
}

/* ---------- limpeza/validação de URL e chave ---------- */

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

/* ---------- armazenamento ---------- */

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
    // já salva a URL limpa (corrige quem colou o endereço do dashboard)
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
