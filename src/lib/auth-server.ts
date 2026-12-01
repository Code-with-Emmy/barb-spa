import 'server-only';

import { redirect } from 'next/navigation';
import { createServerSupabaseClient } from './supabase/server';
import type { AccountRole, AccountStatus } from '@/types/database';

export type AuthProfile = {
  id: string;
  email: string | null;
  full_name: string | null;
  role: AccountRole;
  status: AccountStatus;
  phone: string | null;
  avatar_url: string | null;
};

export type AuthContext = {
  supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>;
  user: {
    id: string;
    email?: string | null;
    email_confirmed_at?: string | null;
  } | null;
  profile: AuthProfile | null;
};

export type AuthenticatedContext = AuthContext & {
  user: NonNullable<AuthContext['user']>;
  profile: AuthProfile;
};

/**
 * Resolves the current user and profile using the request-scoped server client.
 * RLS restricts the profile read to the signed-in user.
 */
export async function getAuthContext(): Promise<AuthContext> {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { supabase, user: null, profile: null };
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, email, full_name, role, status, phone, avatar_url')
    .eq('id', user.id)
    .maybeSingle();

  return { supabase, user, profile };
}

/**
 * Server-side authentication boundary for protected routes. Middleware also
 * redirects anonymous visitors, but this check is the authoritative guard.
 */
export async function requireUser(nextPath: string): Promise<AuthenticatedContext> {
  const context = await getAuthContext();

  if (!context.user) {
    redirect(`/auth/login?next=${encodeURIComponent(nextPath)}`);
  }

  if (!context.profile || context.profile.status !== 'active') {
    redirect('/auth/login?error=inactive');
  }

  return context as AuthenticatedContext;
}

/**
 * Server-side role boundary. Use in layouts for provider and admin areas.
 */
export async function requireRole(
  allowedRoles: readonly AccountRole[],
  nextPath: string,
): Promise<AuthenticatedContext> {
  const context = await requireUser(nextPath);

  if (!allowedRoles.includes(context.profile.role)) {
    redirect('/account?error=forbidden');
  }

  return context;
}
