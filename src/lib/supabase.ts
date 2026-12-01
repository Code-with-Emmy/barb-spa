/**
 * Backwards-compatible browser client entry point.
 *
 * New code should import from `@/lib/supabase/client` (browser) or
 * `@/lib/supabase/server` (server). The service-role client lives in
 * `@/lib/supabase/admin` and is guarded by `server-only`; it is intentionally
 * never re-exported here so it cannot be pulled into a client bundle.
 */
export {
  supabase,
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from './supabase/client';
