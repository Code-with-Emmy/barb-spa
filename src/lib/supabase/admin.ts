import 'server-only';

import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { supabaseUrl } from './config';

/**
 * Service-role Supabase client. This module is protected by `server-only` so a
 * client component that imports it fails the build instead of shipping the
 * key to the browser.
 *
 * Never call this from a route that trusts user input for authorization. Use it
 * only for trusted administrative workflows after verifying the caller through
 * the request-scoped server client.
 */
export function createAdminSupabaseClient() {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!serviceRoleKey) {
    throw new Error(
      'SUPABASE_SERVICE_ROLE_KEY is not configured. Admin operations are unavailable.',
    );
  }

  return createClient<Database>(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
}
