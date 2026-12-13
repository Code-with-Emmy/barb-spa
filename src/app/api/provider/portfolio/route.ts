import { NextResponse } from 'next/server';
import { enforceRateLimit, jsonError } from '@/lib/api';
import { getAuthContext } from '@/lib/auth-server';
import { portfolioMediaSchema } from '@/lib/validation/provider';
import { addProviderPortfolioMedia } from '@/lib/services/provider-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, 'provider:portfolio:post', 30, 60_000);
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

  const parsed = portfolioMediaSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      parsed.error.issues[0]?.message ?? 'Invalid portfolio media payload.',
      400,
    );
  }

  try {
    const media = await addProviderPortfolioMedia(ctx.user.id, parsed.data);
    return NextResponse.json(
      { media },
      { status: 200, headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : 'Unable to add portfolio media.',
      400,
    );
  }
}
