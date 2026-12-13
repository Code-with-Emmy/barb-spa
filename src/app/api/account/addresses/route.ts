import { NextResponse } from 'next/server';
import { enforceRateLimit, jsonError } from '@/lib/api';
import { getAuthContext } from '@/lib/auth-server';
import { customerAddressSchema } from '@/lib/validation/customer';
import { addCustomerAddress } from '@/lib/services/customer-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, 'account:addresses', 20, 60_000);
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

  const parsed = customerAddressSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? 'Invalid address.', 400);
  }

  try {
    const address = await addCustomerAddress(ctx.user.id, parsed.data);
    return NextResponse.json({ address }, { status: 201 });
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : 'Unable to save address.',
      400,
    );
  }
}
