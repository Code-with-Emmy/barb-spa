import { NextResponse } from 'next/server';
import { enforceRateLimit, jsonError } from '@/lib/api';
import { getAuthContext } from '@/lib/auth-server';
import { submitReviewSchema } from '@/lib/validation/customer';
import { submitVerifiedReview } from '@/lib/services/customer-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, 'reviews:submit', 15, 60_000);
  if (limited) return limited;

  const ctx = await getAuthContext();
  if (!ctx.user) {
    return jsonError('Authentication required.', 401);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError('Invalid JSON payload.', 400);
  }

  const parsed = submitReviewSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      parsed.error.issues[0]?.message ?? 'Invalid review submission.',
      400,
    );
  }

  try {
    const review = await submitVerifiedReview(parsed.data);
    return NextResponse.json({ review }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to submit review.';
    const status = msg.includes('FORBIDDEN') ? 403 : 400;
    return jsonError(msg, status);
  }
}
