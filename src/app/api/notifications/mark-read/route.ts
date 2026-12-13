import { NextResponse } from 'next/server';
import { enforceRateLimit, jsonError } from '@/lib/api';
import { getAuthContext } from '@/lib/auth-server';
import { markNotificationsRead } from '@/lib/services/customer-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, 'notifications:mark-read', 30, 60_000);
  if (limited) return limited;

  const ctx = await getAuthContext();
  if (!ctx.user) {
    return jsonError('Authentication required.', 401);
  }

  await markNotificationsRead(ctx.user.id);
  return NextResponse.json({ ok: true }, { status: 200 });
}
