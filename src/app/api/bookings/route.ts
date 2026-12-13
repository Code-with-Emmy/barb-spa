import { NextResponse } from 'next/server';
import { enforceRateLimit, jsonError } from '@/lib/api';
import { getAuthContext } from '@/lib/auth-server';
import { createBookingSchema } from '@/lib/validation/booking';
import {
  createBookingViaRpc,
  listBookingsForCustomer,
} from '@/lib/services/booking-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const limited = enforceRateLimit(request, 'bookings:list', 60, 60_000);
  if (limited) return limited;

  const ctx = await getAuthContext();
  if (!ctx.user) {
    return jsonError('Authentication required.', 401);
  }

  const bookings = await listBookingsForCustomer(ctx.user.id);
  return NextResponse.json(
    { bookings },
    { status: 200, headers: { 'Cache-Control': 'no-store' } },
  );
}

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, 'bookings:create', 20, 60_000);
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

  const parsed = createBookingSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      parsed.error.issues[0]?.message ?? 'Invalid booking request.',
      400,
    );
  }

  try {
    const booking = await createBookingViaRpc(parsed.data);
    return NextResponse.json(
      { booking },
      { status: 201, headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to create booking.';
    const status = msg.includes('SLOT_UNAVAILABLE') ? 409 : 400;
    return jsonError(msg, status);
  }
}
