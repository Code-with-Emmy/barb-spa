// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { computePaymentBreakdown } from '@/lib/payments/pricing';

describe('Phase 6 NGN Pricing & Commission Math', () => {
  it('computes 10% platform commission and provider net on full payment', () => {
    const res = computePaymentBreakdown({
      totalKobo: 2_000_000, // ₦20,000
      depositDueKobo: 500_000,
      paymentKind: 'full',
      commissionBps: 1000, // 10%
    });

    expect(res).toEqual({
      amountKobo: 2_000_000,
      platformFeeKobo: 200_000,
      providerNetKobo: 1_800_000,
      commissionBps: 1000,
    });
  });

  it('clamps deposit to totalKobo and supports balance payment', () => {
    const deposit = computePaymentBreakdown({
      totalKobo: 1_500_000,
      depositDueKobo: 2_000_000, // exceeds total -> clamped to 1_500_000
      paymentKind: 'deposit',
      commissionBps: 1000,
    });
    expect(deposit.amountKobo).toBe(1_500_000);

    const balance = computePaymentBreakdown({
      totalKobo: 1_500_000,
      depositDueKobo: 500_000,
      alreadyPaidKobo: 500_000,
      paymentKind: 'balance',
      commissionBps: 1000,
    });
    expect(balance.amountKobo).toBe(1_000_000);
    expect(balance.platformFeeKobo).toBe(100_000);
    expect(balance.providerNetKobo).toBe(900_000);
  });

  it('throws when no remaining balance is due', () => {
    expect(() =>
      computePaymentBreakdown({
        totalKobo: 1_000_000,
        depositDueKobo: 0,
        alreadyPaidKobo: 1_000_000,
        paymentKind: 'balance',
        commissionBps: 1000,
      }),
    ).toThrow(/No remaining NGN balance/i);
  });
});
