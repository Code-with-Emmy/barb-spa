import { NextResponse } from 'next/server';
import { enforceRateLimit, jsonError } from '@/lib/api';
import { availabilityQuerySchema } from '@/lib/validation/booking';
import { getAvailableSlotsForService } from '@/lib/services/booking-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const limited = enforceRateLimit(request, 'availability:get', 90, 60_000);
  if (limited) return limited;

  const { searchParams } = new URL(request.url);
  const parsed = availabilityQuerySchema.safeParse({
    providerId: searchParams.get('providerId'),
    serviceId: searchParams.get('serviceId'),
    date: searchParams.get('date'),
  });

  if (!parsed.success) {
    return jsonError(
      parsed.error.issues[0]?.message ?? 'Invalid availability parameters.',
      400,
    );
  }

  const result = await getAvailableSlotsForService(parsed.data);
  return NextResponse.json(result, {
    status: 200,
    headers: { 'Cache-Control': 'no-store' },
  });
}
