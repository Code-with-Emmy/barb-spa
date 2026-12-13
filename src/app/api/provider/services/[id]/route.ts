import { NextResponse } from 'next/server';
import { z } from 'zod';
import { enforceRateLimit, jsonError } from '@/lib/api';
import { getAuthContext } from '@/lib/auth-server';
import { deleteProviderService } from '@/lib/services/provider-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const idSchema = z.string().uuid();

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const limited = enforceRateLimit(request, 'provider:services:delete', 30, 60_000);
  if (limited) return limited;

  const ctx = await getAuthContext();
  if (!ctx.user) {
    return jsonError('Authentication required.', 401);
  }

  const { id } = await context.params;
  const { searchParams } = new URL(request.url);
  const providerId = searchParams.get('providerId');

  if (!idSchema.safeParse(id).success || !idSchema.safeParse(providerId).success) {
    return jsonError('Valid service id and providerId are required.', 400);
  }

  try {
    await deleteProviderService(ctx.user.id, providerId as string, id);
    return NextResponse.json(
      { deleted: true },
      { status: 200, headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : 'Unable to delete service.',
      400,
    );
  }
}
