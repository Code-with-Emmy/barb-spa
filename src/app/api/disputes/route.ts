import { NextResponse } from 'next/server';
import { enforceRateLimit, jsonError } from '@/lib/api';
import { getAuthContext } from '@/lib/auth-server';
import { openDisputeSchema } from '@/lib/validation/customer';
import { openBookingDispute } from '@/lib/services/customer-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, 'disputes:open', 10, 60_000);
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

  const parsed = openDisputeSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      parsed.error.issues[0]?.message ?? 'Invalid support dispute details.',
      400,
    );
  }

  try {
    const dispute = await openBookingDispute(ctx.user.id, parsed.data);
    return NextResponse.json({ dispute }, { status: 201 });
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : 'Unable to open dispute.',
      400,
    );
  }
}
