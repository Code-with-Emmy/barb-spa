import { NextResponse } from 'next/server';
import { z } from 'zod';
import { enforceRateLimit, jsonError } from '@/lib/api';
import { getAuthContext } from '@/lib/auth-server';
import { getBookingDetailForActor } from '@/lib/services/booking-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const uuidSchema = z.string().uuid();

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const limited = enforceRateLimit(request, 'bookings:detail', 60, 60_000);
  if (limited) return limited;

  const ctx = await getAuthContext();
  if (!ctx.user) {
    return jsonError('Authentication required.', 401);
  }

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return jsonError('Invalid booking ID.', 400);
  }

  const detail = await getBookingDetailForActor(id);
  if (!detail) {
    return jsonError('Booking not found.', 404);
  }

  return NextResponse.json(detail, {
    status: 200,
    headers: { 'Cache-Control': 'no-store' },
  });
}
