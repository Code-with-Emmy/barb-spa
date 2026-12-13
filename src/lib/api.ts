import { NextResponse } from 'next/server';
import { checkRateLimit, getClientKey } from './security/rate-limit';
import type { AccountRole } from '@/types/database';

/**
 * Allows only same-origin, absolute paths as post-auth redirect targets.
 * Rejects protocol-relative (`//evil.com`), absolute URLs and backslash tricks.
 */
export function sanitizeRedirectPath(
  value: unknown,
  fallback = '/account',
): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (!trimmed.startsWith('/')) return fallback;
  if (trimmed.startsWith('//') || trimmed.includes('\\')) return fallback;

  try {
    const url = new URL(trimmed, 'https://barb-spa.invalid');
    if (url.origin !== 'https://barb-spa.invalid') return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}

export function defaultRedirectForRole(role: AccountRole | null | undefined): string {
  switch (role) {
    case 'admin':
      return '/admin/dashboard';
    case 'staff':
      return '/staff/dashboard';
    default:
      return '/account';
  }
}

export function isPathAllowedForRole(
  pathname: string,
  role: AccountRole | null | undefined,
): boolean {
  if (role === 'admin') return true;
  if (role === 'staff') {
    return (
      pathname.startsWith('/staff') ||
      pathname.startsWith('/provider') ||
      pathname.startsWith('/account')
    );
  }
  return pathname.startsWith('/account') || pathname.startsWith('/provider');
}

/** Resolves the canonical site origin for auth email redirects. */
export function getSiteOrigin(request: Request): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, '');
  if (configured && /^https?:\/\//.test(configured)) return configured;
  return new URL(request.url).origin;
}

/** Masks an email for structured logs (never logs the full address). */
export function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return '[invalid]';
  return `${local.slice(0, 1)}***@${domain}`;
}

export function jsonError(
  message: string,
  status: number,
  headers: Record<string, string> = {},
): NextResponse {
  return NextResponse.json(
    { error: message },
    {
      status,
      headers: {
        'Cache-Control': 'no-store',
        ...headers,
      },
    },
  );
}

/**
 * Applies the in-process rate limiter to an auth route. Returns a 429 response
 * when the caller exceeds the limit, otherwise null so the handler can continue.
 */
export function enforceRateLimit(
  request: Request,
  scope: string,
  limit: number,
  windowMs: number,
): NextResponse | null {
  const result = checkRateLimit(getClientKey(request, scope), {
    limit,
    windowMs,
  });

  if (result.allowed) return null;

  return jsonError('Too many attempts. Please try again later.', 429, {
    'Retry-After': String(result.retryAfterSeconds),
    'X-RateLimit-Limit': String(result.limit),
    'X-RateLimit-Remaining': String(result.remaining),
  });
}
