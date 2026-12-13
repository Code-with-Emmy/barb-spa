import { NextResponse } from 'next/server';
import { enforceRateLimit, jsonError } from '@/lib/api';
import { getAuthContext } from '@/lib/auth-server';
import { availabilityRulesPayloadSchema } from '@/lib/validation/provider';
import { replaceProviderAvailabilityRules } from '@/lib/services/provider-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function PUT(request: Request) {
  const limited = enforceRateLimit(request, 'provider:availability:put', 30, 60_000);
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

  const parsed = availabilityRulesPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      parsed.error.issues[0]?.message ?? 'Invalid availability schedule.',
      400,
    );
  }

  try {
    const rules = await replaceProviderAvailabilityRules(
      ctx.user.id,
      parsed.data.providerId,
      parsed.data.rules,
    );
    return NextResponse.json(
      { rules },
      { status: 200, headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : 'Unable to update availability.',
      400,
    );
  }
}
