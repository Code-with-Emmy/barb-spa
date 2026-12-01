const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const rawAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';

function isHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Supabase is considered configured only when real (non-placeholder) public
 * credentials are present. The local example file ships placeholder values so
 * this returns false for a fresh clone instead of hitting a fake project.
 */
export const isSupabaseConfigured = Boolean(
  rawUrl &&
    rawAnonKey &&
    isHttpUrl(rawUrl) &&
    !rawUrl.includes('your_supabase') &&
    !rawAnonKey.includes('your_supabase'),
);

// Placeholder values keep modules import-safe during build/prerender. No real
// request is ever made when `isSupabaseConfigured` is false.
export const supabaseUrl = isSupabaseConfigured
  ? rawUrl
  : 'https://placeholder.supabase.co';
export const supabaseAnonKey = isSupabaseConfigured
  ? rawAnonKey
  : 'placeholder-anon-key';
