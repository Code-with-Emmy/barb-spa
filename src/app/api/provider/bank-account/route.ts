import { NextResponse } from 'next/server';
import { enforceRateLimit, jsonError } from '@/lib/api';
import { getAuthContext } from '@/lib/auth-server';
import { providerBankAccountSchema } from '@/lib/validation/payment';
import { saveProviderBankAccount } from '@/lib/services/payment-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, 'provider:bank-account', 10, 60_000);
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

  const parsed = providerBankAccountSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      parsed.error.issues[0]?.message ?? 'Invalid Nigerian bank account details.',
      400,
    );
  }

  try {
    const bankAccount = await saveProviderBankAccount(parsed.data);
    return NextResponse.json(
      { bankAccount },
      { status: 200, headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : 'Unable to save bank account.',
      400,
    );
  }
}
