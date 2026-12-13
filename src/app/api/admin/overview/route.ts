import { NextResponse } from 'next/server';
import { enforceRateLimit, jsonError } from '@/lib/api';
import { getAuthContext } from '@/lib/auth-server';
import { getAdminOperationsBundle } from '@/lib/services/admin-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const limited = enforceRateLimit(request, 'admin:overview', 60, 60_000);
  if (limited) return limited;

  const ctx = await getAuthContext();
  if (!ctx.user || ctx.profile?.role !== 'admin') {
    return jsonError('Administrator privileges required.', 403);
  }

  const bundle = await getAdminOperationsBundle();
  return NextResponse.json(bundle, {
    status: 200,
    headers: { 'Cache-Control': 'no-store' },
  });
}
