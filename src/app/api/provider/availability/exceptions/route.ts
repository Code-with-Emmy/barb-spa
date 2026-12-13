import { NextResponse } from 'next/server';
import { enforceRateLimit, jsonError } from '@/lib/api';
import { getAuthContext } from '@/lib/auth-server';
import { availabilityExceptionSchema } from '@/lib/validation/provider';
import { addProviderAvailabilityException } from '@/lib/services/provider-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, 'provider:exceptions:post', 30, 60_000);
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

  const parsed = availabilityExceptionSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      parsed.error.issues[0]?.message ?? 'Invalid availability exception.',
      400,
    );
  }

  try {
    const exception = await addProviderAvailabilityException(ctx.user.id, parsed.data);
    return NextResponse.json(
      { exception },
      { status: 200, headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : 'Unable to save availability exception.',
      400,
    );
  }
}
