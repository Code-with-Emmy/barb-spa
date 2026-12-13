import { NextResponse } from 'next/server';
import { z } from 'zod';
import { enforceRateLimit, jsonError } from '@/lib/api';
import { getAuthContext } from '@/lib/auth-server';
import { providerBookingActionSchema } from '@/lib/validation/booking';
import { providerRespondToBookingViaRpc } from '@/lib/services/booking-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const uuidSchema = z.string().uuid();

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const limited = enforceRateLimit(request, 'bookings:provider-action', 30, 60_000);
  if (limited) return limited;

  const ctx = await getAuthContext();
  if (!ctx.user) {
    return jsonError('Authentication required.', 401);
  }

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return jsonError('Invalid booking ID.', 400);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError('Invalid JSON payload.', 400);
  }

  const parsed = providerBookingActionSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      parsed.error.issues[0]?.message ?? 'Invalid booking action.',
      400,
    );
  }

  try {
    const booking = await providerRespondToBookingViaRpc({
      bookingId: id,
      ...parsed.data,
    });
    return NextResponse.json(
      { booking },
      { status: 200, headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to update booking.';
    const status = msg.includes('SLOT_UNAVAILABLE')
      ? 409
      : msg.includes('FORBIDDEN')
        ? 403
        : 400;
    return jsonError(msg, status);
  }
}
