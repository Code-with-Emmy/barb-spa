import { NextResponse } from 'next/server';
import { z } from 'zod';
import { enforceRateLimit, jsonError } from '@/lib/api';
import { getAuthContext } from '@/lib/auth-server';
import { adminDisputeResolutionSchema } from '@/lib/validation/admin';
import { adminResolveDispute } from '@/lib/services/admin-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const uuidSchema = z.string().uuid();

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const limited = enforceRateLimit(request, 'admin:disputes:resolve', 20, 60_000);
  if (limited) return limited;

  const ctx = await getAuthContext();
  if (!ctx.user || ctx.profile?.role !== 'admin') {
    return jsonError('Administrator privileges required.', 403);
  }

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return jsonError('Invalid dispute ID.', 400);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError('Invalid JSON payload.', 400);
  }

  const parsed = adminDisputeResolutionSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? 'Invalid dispute resolution.', 400);
  }

  try {
    const dispute = await adminResolveDispute({
      disputeId: id,
      ...parsed.data,
    });
    return NextResponse.json({ dispute }, { status: 200 });
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : 'Unable to resolve dispute.',
      400,
    );
  }
}
