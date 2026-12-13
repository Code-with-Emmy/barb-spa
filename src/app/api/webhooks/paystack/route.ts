import { NextResponse } from 'next/server';
import { jsonError } from '@/lib/api';
import { verifyPaystackWebhookSignature } from '@/lib/payments/paystack';
import { confirmWebhookEvent } from '@/lib/services/payment-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get('x-paystack-signature');

  if (!verifyPaystackWebhookSignature(rawBody, signature)) {
    return jsonError('Invalid Paystack webhook signature.', 401);
  }

  let event: {
    event?: string;
    data?: {
      id?: string | number;
      reference?: string;
      amount?: number;
      currency?: string;
      gateway_response?: string;
    };
  };

  try {
    event = JSON.parse(rawBody);
  } catch {
    return jsonError('Malformed webhook JSON.', 400);
  }

  const eventType = event.event ?? '';
  const data = event.data ?? {};
  const reference = typeof data.reference === 'string' ? data.reference : '';

  if (!reference) {
    return NextResponse.json({ received: true }, { status: 200 });
  }

  if (eventType === 'charge.success' || eventType === 'charge.failed') {
    try {
      await confirmWebhookEvent({
        reference,
        amountKobo: Number(data.amount ?? 0),
        currency: String(data.currency ?? 'NGN'),
        eventId: `webhook:${data.id ?? reference}:${eventType}`,
        eventType,
        rawPayload: event as Record<string, unknown>,
        succeeded: eventType === 'charge.success',
        failureReason: data.gateway_response ?? null,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Webhook processing error';
      if (msg.includes('AMOUNT_MISMATCH') || msg.includes('CURRENCY_MISMATCH')) {
        return jsonError(msg, 409);
      }
      return jsonError(msg, 400);
    }
  }

  return NextResponse.json({ received: true }, { status: 200 });
}
