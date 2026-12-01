import 'server-only';

import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import type { Database } from '@/types/database';
import { supabaseAnonKey, supabaseUrl } from './config';

/**
 * Request-scoped Supabase client for Server Components, Route Handlers and
 * Server Actions. Auth cookies are read from and written to the Next.js cookie
 * store, which is what makes SSR sessions and refresh work.
 */
export async function createServerSupabaseClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Server Components cannot mutate cookies. Middleware performs the
          // refresh in that case, so ignoring the error is expected.
        }
      },
    },
  });
}
