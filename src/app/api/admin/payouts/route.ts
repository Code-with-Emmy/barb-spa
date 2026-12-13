import { NextResponse } from 'next/server';
import { enforceRateLimit, jsonError } from '@/lib/api';
import { getAuthContext } from '@/lib/auth-server';
import { adminPayoutSchema } from '@/lib/validation/admin';
import { adminCreatePayout } from '@/lib/services/admin-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, 'admin:payouts', 15, 60_000);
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

  const parsed = adminPayoutSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? 'Invalid payout payload.', 400);
  }

  try {
    const payout = await adminCreatePayout({
      ...parsed.data,
      actorId: ctx.user.id,
    });
    return NextResponse.json({ payout }, { status: 201 });
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : 'Unable to create payout.',
      400,
    );
  }
}
