import { NextResponse } from 'next/server';
import {
  enforceRateLimit,
  getSiteOrigin,
  jsonError,
  maskEmail,
  sanitizeRedirectPath,
} from '@/lib/api';
import { logger } from '@/lib/logger';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { signupSchema } from '@/lib/validation/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, 'auth:signup', 5, 10 * 60_000);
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

  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      parsed.error.issues[0]?.message ?? 'Check the form and try again.',
      400,
    );
  }

  const { email, password, fullName, accountIntent, providerKind } = parsed.data;
  const origin = getSiteOrigin(request);
  const next = sanitizeRedirectPath('/account');
  const supabase = await createServerSupabaseClient();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
      // Account intent is onboarding metadata only. The database trigger always
      // provisions the role as `customer`; no client input can change it.
      data: {
        full_name: fullName,
        account_intent: accountIntent ?? 'customer',
        provider_kind: providerKind ?? null,
      },
    },
  });

  if (error) {
    logger.warn('auth.signup_failed', {
      email: maskEmail(email),
      code: error.code,
    });
    return jsonError(
      'We could not create that account. Check your details or try signing in.',
      400,
    );
  }

  logger.info('auth.signup_succeeded', {
    email: maskEmail(email),
    requiresVerification: !data.session,
  });

  return NextResponse.json(
    {
      ok: true,
      requiresEmailVerification: !data.session,
      message: data.session
        ? 'Account created. You are signed in.'
        : 'Account created. Check your email to verify your address before signing in.',
    },
    { status: 201, headers: { 'Cache-Control': 'no-store' } },
  );
}
