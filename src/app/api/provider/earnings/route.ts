import { NextResponse } from 'next/server';
import { enforceRateLimit, jsonError } from '@/lib/api';
import { getAuthContext } from '@/lib/auth-server';
import { getProviderWorkspaceForUser } from '@/lib/services/provider-service';
import { getProviderEarningsSummary } from '@/lib/services/payment-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const limited = enforceRateLimit(request, 'provider:earnings', 30, 60_000);
  if (limited) return limited;

  const ctx = await getAuthContext();
  if (!ctx.user) {
    return jsonError('Authentication required.', 401);
  }

  const workspace = await getProviderWorkspaceForUser(ctx.user.id);
  if (!workspace.provider) {
    return jsonError('Provider workspace not found.', 404);
  }

  const summary = await getProviderEarningsSummary(workspace.provider.id);
  return NextResponse.json(
    { summary },
    { status: 200, headers: { 'Cache-Control': 'no-store' } },
  );
}
