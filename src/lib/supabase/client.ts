import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import { supabaseAnonKey, supabaseUrl } from './config';

let browserClient: SupabaseClient | undefined;

/**
 * Browser Supabase client backed by cookies so the session created here is
 * visible to the server and middleware. Always prefer this factory in client
 * components.
 */
export function getSupabaseBrowserClient(): SupabaseClient {
  if (!browserClient) {
    browserClient = createBrowserClient(supabaseUrl, supabaseAnonKey);
  }
  return browserClient;
}

/**
 * Backwards-compatible lazy proxy for existing call sites. The real client is
 * created on first property access, which keeps server-side prerendering of
 * client components safe.
 */
export const supabase = new Proxy({} as SupabaseClient, {
  get(_target, property, receiver) {
    const client = getSupabaseBrowserClient();
    return Reflect.get(client, property, receiver);
  },
});

export { isSupabaseConfigured } from './config';
