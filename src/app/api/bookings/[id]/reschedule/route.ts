import { NextResponse } from 'next/server';
import { z } from 'zod';
import { enforceRateLimit, jsonError } from '@/lib/api';
import { getAuthContext } from '@/lib/auth-server';
import { rescheduleBookingSchema } from '@/lib/validation/booking';
import { rescheduleBookingSafely } from '@/lib/services/booking-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const uuidSchema = z.string().uuid();

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const limited = enforceRateLimit(request, 'bookings:reschedule', 15, 60_000);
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

  const parsed = rescheduleBookingSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      parsed.error.issues[0]?.message ?? 'Invalid reschedule payload.',
      400,
    );
  }

  try {
    const replacement = await rescheduleBookingSafely({
      originalBookingId: id,
      ...parsed.data,
    });
    return NextResponse.json(
      { booking: replacement },
      { status: 201, headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to reschedule booking.';
    const status = msg.includes('SLOT_UNAVAILABLE') ? 409 : 400;
    return jsonError(msg, status);
  }
}
