// @vitest-environment node
import crypto from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

const mockConfirmWebhookEvent = vi.fn();

vi.mock('@/lib/services/payment-service', () => ({
  confirmWebhookEvent: (...args: unknown[]) => mockConfirmWebhookEvent(...args),
}));

import { verifyPaystackWebhookSignature } from '@/lib/payments/paystack';
import { POST as postWebhook } from '@/app/api/webhooks/paystack/route';

const TEST_SECRET = 'sk_test_00000000000000000000000000000000';

function sign(body: string, secret = TEST_SECRET): string {
  return crypto.createHmac('sha512', secret).update(body, 'utf8').digest('hex');
}

describe('Phase 6 Paystack Webhook Security', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.PAYSTACK_SECRET_KEY = TEST_SECRET;
  });

  it('verifies valid HMAC-SHA512 signatures and rejects tampered payloads', () => {
    const payload = JSON.stringify({ event: 'charge.success', data: { reference: 'ref-1' } });
    const validSig = sign(payload);

    expect(verifyPaystackWebhookSignature(payload, validSig, TEST_SECRET)).toBe(true);
    expect(verifyPaystackWebhookSignature(payload + ' ', validSig, TEST_SECRET)).toBe(false);
    expect(verifyPaystackWebhookSignature(payload, null, TEST_SECRET)).toBe(false);
  });

  it('returns 401 when webhook signature is invalid', async () => {
    const body = JSON.stringify({ event: 'charge.success', data: { reference: 'ref-1' } });
    const req = new Request('http://localhost/api/webhooks/paystack', {
      method: 'POST',
      headers: { 'x-paystack-signature': 'deadbeef' },
      body,
    });

    const res = await postWebhook(req);
    expect(res.status).toBe(401);
    expect(mockConfirmWebhookEvent).not.toHaveBeenCalled();
  });

  it('returns 409 on amount mismatch and 200 on verified charge.success', async () => {
    const body = JSON.stringify({
      event: 'charge.success',
      data: { id: 99, reference: 'BSPAY-1', amount: 1500000, currency: 'NGN' },
    });

    mockConfirmWebhookEvent.mockRejectedValueOnce(new Error('AMOUNT_MISMATCH: bad'));
    const mismatchRes = await postWebhook(
      new Request('http://localhost/api/webhooks/paystack', {
        method: 'POST',
        headers: { 'x-paystack-signature': sign(body) },
        body,
      }),
    );
    expect(mismatchRes.status).toBe(409);

    mockConfirmWebhookEvent.mockResolvedValueOnce({ status: 'succeeded' });
    const okRes = await postWebhook(
      new Request('http://localhost/api/webhooks/paystack', {
        method: 'POST',
        headers: { 'x-paystack-signature': sign(body) },
        body,
      }),
    );
    expect(okRes.status).toBe(200);
  });
});
