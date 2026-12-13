import { NextResponse } from 'next/server';
import { z } from 'zod';
import { enforceRateLimit, jsonError } from '@/lib/api';
import { getAuthContext } from '@/lib/auth-server';
import { submitProviderForReviewWithValidation } from '@/lib/services/provider-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const submitSchema = z.object({
  providerId: z.string().uuid(),
});

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, 'provider:submit', 15, 60_000);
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

  const parsed = submitSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError('Valid providerId is required.', 400);
  }

  try {
    const provider = await submitProviderForReviewWithValidation(
      ctx.user.id,
      parsed.data.providerId,
    );
    return NextResponse.json(
      { provider },
      { status: 200, headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : 'Unable to submit provider for review.',
      400,
    );
  }
}
