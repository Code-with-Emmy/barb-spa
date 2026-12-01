import { NextResponse } from 'next/server';
import {
  enforceRateLimit,
  getSiteOrigin,
  jsonError,
  maskEmail,
} from '@/lib/api';
import { logger } from '@/lib/logger';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { forgotPasswordSchema } from '@/lib/validation/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const limited = enforceRateLimit(
    request,
    'auth:forgot-password',
    5,
    10 * 60_000,
  );
  if (limited) return limited;

  if (!isSupabaseConfigured) {
    return jsonError('Authentication is not configured in this environment.', 503);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError('Invalid request body.', 400);
  }

  const parsed = forgotPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError('Enter a valid email address.', 400);
  }

  const { email } = parsed.data;
  const origin = getSiteOrigin(request);
  const supabase = await createServerSupabaseClient();

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(
      '/auth/reset-password',
    )}`,
  });

  if (error) {
    // Do not reveal whether the account exists, but keep an audit trail.
    logger.warn('auth.password_reset_request_failed', {
      email: maskEmail(email),
      code: error.code,
    });
  } else {
    logger.info('auth.password_reset_requested', { email: maskEmail(email) });
  }

  return NextResponse.json(
    {
      ok: true,
      message:
        'If an account exists for that address, a password reset link has been sent.',
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
