import { NextResponse } from 'next/server';
import { jsonError } from '@/lib/api';
import { getAuthContext } from '@/lib/auth-server';
import { reconcilePendingPaymentsJob } from '@/lib/services/payment-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const authHeader = request.headers.get('authorization');

  let authorized = false;
  if (cronSecret && authHeader === `Bearer ${cronSecret}`) {
    authorized = true;
  } else {
    const ctx = await getAuthContext();
    if (ctx.user && ctx.profile?.role === 'admin') {
      authorized = true;
    }
  }

  if (!authorized) {
    return jsonError('Unauthorized job invocation.', 401);
  }

  const result = await reconcilePendingPaymentsJob();
  return NextResponse.json(result, {
    status: 200,
    headers: { 'Cache-Control': 'no-store' },
  });
}
