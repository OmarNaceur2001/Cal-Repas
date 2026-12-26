import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getSupabasePublicConfig } from './supabaseConfig';

let client: SupabaseClient | null = null;

export { isSupabaseConfigured } from './supabaseConfig';

export function getSupabaseClient(): SupabaseClient {
  const { url, publishableKey } = getSupabasePublicConfig();

  if (!client) {
    client = createClient(url, publishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }

  return client;
}
