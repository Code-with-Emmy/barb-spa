import { beforeEach, describe, expect, it } from 'vitest';
import {
  checkRateLimit,
  getClientKey,
  resetRateLimitStore,
} from '@/lib/security/rate-limit';

beforeEach(() => resetRateLimitStore());

describe('rate limiting', () => {
  it('allows requests up to the limit and blocks the next one', () => {
    const options = { limit: 3, windowMs: 60_000, now: 1_000 };
    expect(checkRateLimit('k', options).allowed).toBe(true);
    expect(checkRateLimit('k', options).allowed).toBe(true);
    expect(checkRateLimit('k', options).allowed).toBe(true);

    const blocked = checkRateLimit('k', options);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });

  it('resets after the window expires', () => {
    expect(
      checkRateLimit('k', { limit: 1, windowMs: 1_000, now: 0 }).allowed,
    ).toBe(true);
    expect(
      checkRateLimit('k', { limit: 1, windowMs: 1_000, now: 500 }).allowed,
    ).toBe(false);
    expect(
      checkRateLimit('k', { limit: 1, windowMs: 1_000, now: 1_001 }).allowed,
    ).toBe(true);
  });

  it('keeps separate buckets per key', () => {
    const options = { limit: 1, windowMs: 60_000, now: 0 };
    expect(checkRateLimit('a', options).allowed).toBe(true);
    expect(checkRateLimit('b', options).allowed).toBe(true);
    expect(checkRateLimit('a', options).allowed).toBe(false);
  });

  it('derives a key from forwarded headers', () => {
    const request = new Request('https://example.test', {
      headers: { 'x-forwarded-for': '203.0.113.9, 10.0.0.1' },
    });
    expect(getClientKey(request, 'auth:login')).toBe('auth:login:203.0.113.9');
  });

  it('falls back to an unknown key without headers', () => {
    const request = new Request('https://example.test');
    expect(getClientKey(request, 'auth:login')).toBe('auth:login:unknown');
  });
});
