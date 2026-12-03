import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const STORAGE_URL_KEY = 'vaz21099_supabase_url';
const STORAGE_KEY_KEY = 'vaz21099_supabase_anon_key';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

export function getSupabaseConfig(): SupabaseConfig {
  const envUrl = import.meta.env.VITE_SUPABASE_URL?.trim() || '';
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() || '';
  if (envUrl && envKey) {
    return { url: envUrl, anonKey: envKey };
  }
  return {
    url: localStorage.getItem(STORAGE_URL_KEY)?.trim() || '',
    anonKey: localStorage.getItem(STORAGE_KEY_KEY)?.trim() || '',
  };
}

export function saveSupabaseConfig(config: SupabaseConfig): void {
  localStorage.setItem(STORAGE_URL_KEY, config.url.trim());
  localStorage.setItem(STORAGE_KEY_KEY, config.anonKey.trim());
}

export function clearSupabaseConfig(): void {
  localStorage.removeItem(STORAGE_URL_KEY);
  localStorage.removeItem(STORAGE_KEY_KEY);
}

export function createSupabaseClient(): SupabaseClient | null {
  const { url, anonKey } = getSupabaseConfig();
  if (!url || !anonKey) return null;
  return createClient(url, anonKey);
}
