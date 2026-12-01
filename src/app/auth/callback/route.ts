import { NextResponse } from 'next/server';
import { sanitizeRedirectPath } from '@/lib/api';
import { logger } from '@/lib/logger';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type EmailOtpType =
  | 'signup'
  | 'invite'
  | 'magiclink'
  | 'recovery'
  | 'email_change'
  | 'email';

function redirectTo(request: Request, path: string): NextResponse {
  const url = new URL(request.url);
  return NextResponse.redirect(new URL(path, url.origin));
}

/**
 * Handles Supabase email links: PKCE `code` exchanges (signup confirmation,
 * password recovery) and `token_hash` OTP links. Only same-origin paths are
 * accepted as the post-auth destination.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const next = sanitizeRedirectPath(url.searchParams.get('next'), '/account');

  if (!isSupabaseConfigured) {
    return redirectTo(request, '/auth/login?error=not_configured');
  }

  const providerError =
    url.searchParams.get('error_description') ?? url.searchParams.get('error');
  if (providerError) {
    logger.warn('auth.callback_provider_error', { providerError });
    return redirectTo(request, '/auth/login?error=link_expired');
  }

  const code = url.searchParams.get('code');
  const tokenHash = url.searchParams.get('token_hash');
  const type = url.searchParams.get('type') as EmailOtpType | null;
  const supabase = await createServerSupabaseClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      logger.warn('auth.callback_code_exchange_failed', { code: error.code });
      return redirectTo(request, '/auth/login?error=link_expired');
    }
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type,
    });
    if (error) {
      logger.warn('auth.callback_otp_verify_failed', { code: error.code });
      return redirectTo(request, '/auth/login?error=link_expired');
    }
  } else {
    return redirectTo(request, '/auth/login?error=invalid_link');
  }

  logger.info('auth.callback_succeeded');
  return redirectTo(request, next);
}
