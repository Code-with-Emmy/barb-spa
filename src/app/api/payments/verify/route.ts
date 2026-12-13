import { NextResponse } from 'next/server';
import { enforceRateLimit, jsonError } from '@/lib/api';
import { getAuthContext } from '@/lib/auth-server';
import { confirmPaymentByServerVerification } from '@/lib/services/payment-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const limited = enforceRateLimit(request, 'payments:verify', 30, 60_000);
  if (limited) return limited;

  const ctx = await getAuthContext();
  if (!ctx.user) {
    return jsonError('Authentication required.', 401);
  }

  const { searchParams } = new URL(request.url);
  const reference = searchParams.get('reference')?.trim();
  if (!reference || reference.length < 6) {
    return jsonError('Valid payment reference is required.', 400);
  }

  try {
    const result = await confirmPaymentByServerVerification(reference);
    if (result.payment && result.payment.customer_id !== ctx.user.id) {
      return jsonError('Payment not found.', 404);
    }

    return NextResponse.json(
      {
        status: result.status,
        reference,
        amountKobo: result.payment?.amount_kobo ?? 0,
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to verify payment.';
    const status = msg.includes('AMOUNT_MISMATCH') || msg.includes('CURRENCY_MISMATCH')
      ? 409
      : 400;
    return jsonError(msg, status);
  }
}
