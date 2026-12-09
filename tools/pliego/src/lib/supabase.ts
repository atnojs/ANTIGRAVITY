import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';

export const cloudAvailable =
  supabaseUrl.length > 0 &&
  supabaseAnonKey.length > 0 &&
  !supabaseUrl.includes('tu-proyecto.supabase.co');

const preferenceKey = 'pliego_storage_mode_v1';
const preference = localStorage.getItem(preferenceKey);
const hasLocalAccount = Boolean(localStorage.getItem('pliego_local_accounts_v1') || localStorage.getItem('pliego_local_session_v1'));
export const isSupabaseConfigured = cloudAvailable && (preference ? preference === 'cloud' : !hasLocalAccount);

export function switchStorageMode() {
  localStorage.setItem(preferenceKey, isSupabaseConfigured ? 'local' : 'cloud');
  window.location.reload();
}

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;
