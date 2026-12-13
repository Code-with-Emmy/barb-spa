import { NextResponse } from 'next/server';
import { enforceRateLimit, getSiteOrigin, jsonError } from '@/lib/api';
import { getAuthContext } from '@/lib/auth-server';
import { initializePaymentSchema } from '@/lib/validation/payment';
import { initializeBookingPayment } from '@/lib/services/payment-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, 'payments:init', 20, 60_000);
  if (limited) return limited;

  const ctx = await getAuthContext();
  if (!ctx.user || !ctx.user.email) {
    return jsonError('Authentication required.', 401);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError('Invalid JSON payload.', 400);
  }

  const parsed = initializePaymentSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      parsed.error.issues[0]?.message ?? 'Invalid payment request.',
      400,
    );
  }

  try {
    const result = await initializeBookingPayment({
      customerId: ctx.user.id,
      customerEmail: ctx.user.email,
      bookingId: parsed.data.bookingId,
      paymentKind: parsed.data.paymentKind,
      idempotencyKey: parsed.data.idempotencyKey,
      callbackBaseUrl: getSiteOrigin(request),
    });

    return NextResponse.json(
      {
        reference: result.payment.reference,
        amountKobo: result.payment.amount_kobo,
        authorizationUrl: result.authorizationUrl,
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to initialize payment.';
    const status = msg.includes('PAYSTACK_NOT_CONFIGURED') ? 503 : 400;
    return jsonError(msg, status);
  }
}
