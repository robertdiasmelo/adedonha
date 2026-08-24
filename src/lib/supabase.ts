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
  const env = (import.meta as unknown as { env?: Record<string, string> }).env ?? {};
  const envUrl = env.VITE_SUPABASE_URL;
  const envKey = env.VITE_SUPABASE_ANON_KEY;
  if (envUrl && envKey) return { url: envUrl, anonKey: envKey };
  return getStoredConfig();
}

export function saveConfig(url: string, anonKey: string) {
  try {
    localStorage.setItem(LS_URL, url.trim());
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
  const tag = `${cfg.url}|${cfg.anonKey}`;
  if (client && clientFor === tag) return client;
  try {
    client = createClient(cfg.url, cfg.anonKey, {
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
