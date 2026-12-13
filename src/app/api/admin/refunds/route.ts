import { NextResponse } from 'next/server';
import { enforceRateLimit, jsonError } from '@/lib/api';
import { getAuthContext } from '@/lib/auth-server';
import { refundSchema } from '@/lib/validation/payment';
import { issueAdminRefund } from '@/lib/services/payment-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, 'admin:refunds', 15, 60_000);
  if (limited) return limited;

  const ctx = await getAuthContext();
  if (!ctx.user || ctx.profile?.role !== 'admin') {
    return jsonError('Administrator privileges required.', 403);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError('Invalid JSON payload.', 400);
  }

  const parsed = refundSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      parsed.error.issues[0]?.message ?? 'Invalid refund request.',
      400,
    );
  }

  try {
    const refund = await issueAdminRefund({
      ...parsed.data,
      actorId: ctx.user.id,
    });
    return NextResponse.json(
      { refund },
      { status: 200, headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : 'Unable to issue refund.',
      400,
    );
  }
}
