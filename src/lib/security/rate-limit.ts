/**
 * Minimal in-process fixed-window rate limiter.
 *
 * This is intentionally dependency-free and is the "basic where supported"
 * layer for authentication route handlers. In a multi-instance/serverless
 * deployment it is per-instance and therefore best-effort; Supabase Auth also
 * enforces its own per-email/IP limits. See docs/SECURITY.md for the upgrade
 * path (Upstash/Redis or a platform WAF rate limit).
 */

type Bucket = {
  count: number;
  resetAt: number;
};

const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 10_000;

export type RateLimitResult = {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSeconds: number;
};

export function checkRateLimit(
  key: string,
  options: { limit: number; windowMs: number; now?: number },
): RateLimitResult {
  const now = options.now ?? Date.now();
  const existing = buckets.get(key);

  if (!existing || existing.resetAt <= now) {
    if (buckets.size >= MAX_BUCKETS) {
      // Evict expired buckets before allowing unbounded growth.
      for (const [bucketKey, bucket] of buckets) {
        if (bucket.resetAt <= now) buckets.delete(bucketKey);
      }
    }
    buckets.set(key, { count: 1, resetAt: now + options.windowMs });
    return {
      allowed: true,
      limit: options.limit,
      remaining: options.limit - 1,
      retryAfterSeconds: Math.ceil(options.windowMs / 1000),
    };
  }

  existing.count += 1;
  const allowed = existing.count <= options.limit;

  return {
    allowed,
    limit: options.limit,
    remaining: Math.max(0, options.limit - existing.count),
    retryAfterSeconds: Math.max(
      1,
      Math.ceil((existing.resetAt - now) / 1000),
    ),
  };
}

/** Derives a stable client key from common proxy headers. */
export function getClientKey(request: Request, scope: string): string {
  const forwarded = request.headers.get('x-forwarded-for');
  const ip =
    forwarded?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    request.headers.get('cf-connecting-ip') ||
    'unknown';
  return `${scope}:${ip}`;
}

/** Test helper; not used by application code. */
export function resetRateLimitStore(): void {
  buckets.clear();
}
