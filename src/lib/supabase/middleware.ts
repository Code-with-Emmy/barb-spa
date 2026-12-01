import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { isSupabaseConfigured, supabaseAnonKey, supabaseUrl } from './config';

/**
 * Refreshes the Supabase session on every matched request and returns the
 * current user. Refreshed auth cookies are written onto the response so both
 * Server Components and the browser see an up-to-date session.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  if (!isSupabaseConfigured) {
    return { response, user: null as null | { id: string } };
  }

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  // getUser() validates the access token with Supabase and triggers a refresh
  // when needed. Do not use getSession() for authorization decisions.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return { response, user };
}
