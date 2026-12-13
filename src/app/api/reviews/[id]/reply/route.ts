import { NextResponse } from 'next/server';
import { z } from 'zod';
import { enforceRateLimit, jsonError } from '@/lib/api';
import { getAuthContext } from '@/lib/auth-server';
import { providerReplySchema } from '@/lib/validation/customer';
import { replyToReview } from '@/lib/services/customer-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const uuidSchema = z.string().uuid();

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const limited = enforceRateLimit(request, 'reviews:reply', 20, 60_000);
  if (limited) return limited;

  const ctx = await getAuthContext();
  if (!ctx.user) {
    return jsonError('Authentication required.', 401);
  }

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return jsonError('Invalid review ID.', 400);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError('Invalid JSON payload.', 400);
  }

  const parsed = providerReplySchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? 'Reply is required.', 400);
  }

  try {
    const review = await replyToReview({
      reviewId: id,
      reply: parsed.data.reply,
    });
    return NextResponse.json({ review }, { status: 200 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to post reply.';
    return jsonError(msg, msg.includes('FORBIDDEN') ? 403 : 400);
  }
}
