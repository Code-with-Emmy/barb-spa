/**
 * Browser-side authentication helpers.
 *
 * These helpers are convenience wrappers only. They are NOT the security
 * boundary: database RLS and the server-side guards in `@/lib/auth/server`
 * enforce access. Account roles are never accepted from the client; the
 * database always provisions new accounts as `customer`.
 */
import { supabase } from './supabase';

export type AccountRole = 'customer' | 'staff' | 'admin';
export type AccountIntent = 'customer' | 'provider';
export type ProviderKind = 'barber' | 'spa' | 'both';

function getOrigin(): string {
  if (typeof window === 'undefined') return '';
  return window.location.origin;
}

/**
 * Registers a new customer account. Provider intent is stored as metadata for
 * future onboarding but never influences the database role.
 */
export async function signUp(input: {
  email: string;
  password: string;
  fullName: string;
  accountIntent?: AccountIntent;
  providerKind?: ProviderKind;
}) {
  return supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      emailRedirectTo: `${getOrigin()}/auth/callback?next=/account`,
      data: {
        full_name: input.fullName,
        account_intent: input.accountIntent ?? 'customer',
        provider_kind: input.providerKind ?? null,
      },
    },
  });
}

export async function signIn(email: string, password: string) {
  return supabase.auth.signInWithPassword({ email, password });
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  return { error };
}

export async function getCurrentUser() {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  return { user, error };
}

export async function getUserProfile(userId: string) {
  const { data, error } = await supabase
    .from('profiles')
    .select(
      'id, email, full_name, role, status, phone, avatar_url, created_at, updated_at',
    )
    .eq('id', userId)
    .maybeSingle();
  return { data, error };
}

export async function requestPasswordReset(email: string) {
  return supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${getOrigin()}/auth/callback?next=/auth/reset-password`,
  });
}

export async function updatePassword(password: string) {
  return supabase.auth.updateUser({ password });
}

export async function resendVerificationEmail(email: string) {
  return supabase.auth.resend({
    type: 'signup',
    email,
    options: {
      emailRedirectTo: `${getOrigin()}/auth/callback?next=/account`,
    },
  });
}

/**
 * Client-side convenience checks used for UI affordances only. Server routes
 * and RLS remain authoritative.
 */
export async function isAdmin(): Promise<boolean> {
  const { user } = await getCurrentUser();
  if (!user) return false;
  const { data } = await getUserProfile(user.id);
  return data?.role === 'admin' && data.status === 'active';
}

export async function isStaff(): Promise<boolean> {
  const { user } = await getCurrentUser();
  if (!user) return false;
  const { data } = await getUserProfile(user.id);
  return (
    (data?.role === 'staff' || data?.role === 'admin') &&
    data.status === 'active'
  );
}
