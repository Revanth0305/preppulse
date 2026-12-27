import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export interface SupabaseConnectionConfig {
  url: string;
  anonKey: string;
  source: 'env' | 'local';
}

const RUNTIME_CONFIG_KEY = 'preppulse_supabase_cfg_v1';

export function getSupabaseConfig(): SupabaseConnectionConfig | null {
  const envUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
  const envKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();
  if (envUrl && envKey) {
    return { url: envUrl, anonKey: envKey, source: 'env' };
  }

  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(RUNTIME_CONFIG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { url?: string; anonKey?: string };
    const url = parsed.url?.trim() || '';
    const anonKey = parsed.anonKey?.trim() || '';
    if (!url || !anonKey) return null;
    return { url, anonKey, source: 'local' };
  } catch {
    return null;
  }
}

export function saveLocalSupabaseConfig(url: string, anonKey: string): void {
  localStorage.setItem(
    RUNTIME_CONFIG_KEY,
    JSON.stringify({ url: url.trim(), anonKey: anonKey.trim() })
  );
  cachedKey = null;
  cachedClient = null;
}

export function clearLocalSupabaseConfig(): void {
  localStorage.removeItem(RUNTIME_CONFIG_KEY);
  cachedKey = null;
  cachedClient = null;
}

let cachedKey: string | null = null;
let cachedClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  const cfg = getSupabaseConfig();
  if (!cfg) return null;
  const key = `${cfg.url}|${cfg.anonKey}`;
  if (cachedClient && cachedKey === key) return cachedClient;

  try {
    cachedClient = createClient(cfg.url, cfg.anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
    cachedKey = key;
    return cachedClient;
  } catch {
    return null;
  }
}
