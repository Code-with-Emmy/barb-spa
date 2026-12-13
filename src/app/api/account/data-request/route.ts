import { NextResponse } from 'next/server';
import { enforceRateLimit, jsonError } from '@/lib/api';
import { getAuthContext } from '@/lib/auth-server';
import { dataRequestSchema } from '@/lib/validation/customer';
import { requestCustomerDataAction } from '@/lib/services/customer-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, 'account:data-request', 5, 60_000);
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

  const parsed = dataRequestSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError('Invalid data request kind.', 400);
  }

  try {
    const profile = await requestCustomerDataAction(ctx.user.id, parsed.data.kind);
    return NextResponse.json({ profile }, { status: 200 });
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : 'Unable to submit data request.',
      400,
    );
  }
}
