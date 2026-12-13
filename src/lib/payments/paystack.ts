import 'server-only';

import crypto from 'node:crypto';

const PAYSTACK_BASE_URL = 'https://api.paystack.co';

export function getPaystackSecretKey(): string | null {
  const key = process.env.PAYSTACK_SECRET_KEY?.trim();
  if (!key || key.includes('your-') || key.includes('placeholder')) {
    return null;
  }
  return key;
}

export function isPaystackConfigured(): boolean {
  return Boolean(getPaystackSecretKey());
}

/**
 * Verifies Paystack webhook `x-paystack-signature` using HMAC-SHA512 and
 * constant-time comparison against the raw request body.
 */
export function verifyPaystackWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  secretOverride?: string,
): boolean {
  const secret = secretOverride ?? getPaystackSecretKey();
  if (!secret || !signatureHeader) {
    return false;
  }

  const expectedHex = crypto
    .createHmac('sha512', secret)
    .update(rawBody, 'utf8')
    .digest('hex');

  const expectedBuf = Buffer.from(expectedHex, 'utf8');
  const receivedBuf = Buffer.from(signatureHeader.trim(), 'utf8');

  if (expectedBuf.length !== receivedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

export type PaystackInitializeResult = {
  authorizationUrl: string;
  accessCode: string;
  reference: string;
};

export async function initializePaystackTransaction(input: {
  email: string;
  amountKobo: number;
  reference: string;
  callbackUrl: string;
  metadata?: Record<string, unknown>;
}): Promise<PaystackInitializeResult> {
  const secret = getPaystackSecretKey();
  if (!secret) {
    throw new Error(
      'PAYSTACK_NOT_CONFIGURED: Paystack secret key is not configured in this environment.',
    );
  }

  const res = await fetch(`${PAYSTACK_BASE_URL}/transaction/initialize`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${secret}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email: input.email,
      amount: input.amountKobo,
      currency: 'NGN',
      reference: input.reference,
      callback_url: input.callbackUrl,
      metadata: input.metadata ?? {},
    }),
  });

  const payload = await res.json().catch(() => null);
  if (!res.ok || !payload?.status || !payload?.data?.authorization_url) {
    throw new Error(
      payload?.message ?? 'Failed to initialize Paystack transaction.',
    );
  }

  return {
    authorizationUrl: payload.data.authorization_url,
    accessCode: payload.data.access_code,
    reference: payload.data.reference,
  };
}

export type PaystackVerifyResult = {
  status: string;
  reference: string;
  amountKobo: number;
  currency: string;
  id: string;
  gatewayResponse: string | null;
};

export async function verifyPaystackTransaction(
  reference: string,
): Promise<PaystackVerifyResult> {
  const secret = getPaystackSecretKey();
  if (!secret) {
    throw new Error(
      'PAYSTACK_NOT_CONFIGURED: Paystack secret key is not configured in this environment.',
    );
  }

  const res = await fetch(
    `${PAYSTACK_BASE_URL}/transaction/verify/${encodeURIComponent(reference)}`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${secret}`,
      },
      cache: 'no-store',
    },
  );

  const payload = await res.json().catch(() => null);
  if (!res.ok || !payload?.status || !payload?.data) {
    throw new Error(
      payload?.message ?? 'Failed to verify Paystack transaction.',
    );
  }

  return {
    status: String(payload.data.status ?? ''),
    reference: String(payload.data.reference ?? reference),
    amountKobo: Number(payload.data.amount ?? 0),
    currency: String(payload.data.currency ?? ''),
    id: String(payload.data.id ?? reference),
    gatewayResponse: payload.data.gateway_response ?? null,
  };
}
