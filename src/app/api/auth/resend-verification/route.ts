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
    'auth:resend-verification',
    3,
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

  const { error } = await supabase.auth.resend({
    type: 'signup',
    email,
    options: {
      emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(
        '/account',
      )}`,
    },
  });

  if (error) {
    logger.warn('auth.verification_resend_failed', {
      email: maskEmail(email),
      code: error.code,
    });
  } else {
    logger.info('auth.verification_resent', { email: maskEmail(email) });
  }

  return NextResponse.json(
    {
      ok: true,
      message:
        'If the address needs verification, a new verification email has been sent.',
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
