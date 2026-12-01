import { NextResponse } from 'next/server';
import {
  defaultRedirectForRole,
  enforceRateLimit,
  isPathAllowedForRole,
  jsonError,
  maskEmail,
  sanitizeRedirectPath,
} from '@/lib/api';
import { logger } from '@/lib/logger';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { loginSchema } from '@/lib/validation/auth';
import type { AccountRole } from '@/types/database';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, 'auth:login', 10, 60_000);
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

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError('Enter a valid email address and password.', 400);
  }

  const { email, password, next } = parsed.data;
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data.user) {
    logger.warn('auth.login_failed', { email: maskEmail(email) });
    return jsonError('Invalid email or password.', 401);
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, status')
    .eq('id', data.user.id)
    .maybeSingle();

  if (!profile || profile.status !== 'active') {
    await supabase.auth.signOut();
    logger.warn('auth.login_inactive_account', { email: maskEmail(email) });
    return jsonError(
      'This account is not active. Please contact support.',
      403,
    );
  }

  const role = profile.role as AccountRole;
  const requestedNext = sanitizeRedirectPath(next, '');
  const redirectTo =
    requestedNext && isPathAllowedForRole(requestedNext, role)
      ? requestedNext
      : defaultRedirectForRole(role);

  logger.info('auth.login_succeeded', { role });

  return NextResponse.json(
    { ok: true, redirectTo },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
