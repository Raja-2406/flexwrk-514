import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env, isSupabaseAdminReady } from './env.js';

let adminClient: SupabaseClient | null = null;

/**
 * Returns the singleton Supabase Admin client using service_role credentials.
 * Throws a structured error when called without configured Supabase env vars.
 */
export function getSupabaseAdmin(): SupabaseClient {
  if (!isSupabaseAdminReady) {
    const err = new Error('Supabase server environment variables (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY) are not configured.');
    (err as Error & { statusCode?: number }).statusCode = 503;
    throw err;
  }
  if (!adminClient) {
    adminClient = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }
  return adminClient;
}
