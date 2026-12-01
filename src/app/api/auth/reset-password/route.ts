import { NextResponse } from 'next/server';
import { enforceRateLimit, jsonError } from '@/lib/api';
import { logger } from '@/lib/logger';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { resetPasswordSchema } from '@/lib/validation/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const limited = enforceRateLimit(
    request,
    'auth:reset-password',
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

  const parsed = resetPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      parsed.error.issues[0]?.message ?? 'Enter a valid password.',
      400,
    );
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return jsonError(
      'This password reset link is invalid or has expired. Request a new one.',
      401,
    );
  }

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    logger.warn('auth.password_reset_failed', { code: error.code });
    return jsonError(
      'We could not update your password. Request a new reset link.',
      400,
    );
  }

  // Invalidate refresh tokens issued before the password change.
  await supabase.auth.signOut({ scope: 'others' });
  logger.info('auth.password_reset_succeeded');

  return NextResponse.json(
    { ok: true, redirectTo: '/account' },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
