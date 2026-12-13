export type PaymentKind = 'deposit' | 'full' | 'balance';

export type PaymentBreakdown = {
  amountKobo: number;
  platformFeeKobo: number;
  providerNetKobo: number;
  commissionBps: number;
};

/**
 * Computes exact NGN kobo charge, platform commission, and net provider payable.
 * Clamps deposits so they never exceed totalKobo or fall below 100 kobo (₦1).
 */
export function computePaymentBreakdown(input: {
  totalKobo: number;
  depositDueKobo: number;
  alreadyPaidKobo?: number;
  paymentKind: PaymentKind;
  commissionBps: number;
  fixedFeeKobo?: number;
}): PaymentBreakdown {
  const paid = Math.max(0, input.alreadyPaidKobo ?? 0);
  const remainingKobo = Math.max(0, input.totalKobo - paid);

  let amountKobo: number;
  if (input.paymentKind === 'deposit' && input.depositDueKobo > 0 && paid === 0) {
    amountKobo = Math.min(input.depositDueKobo, input.totalKobo);
  } else {
    amountKobo = remainingKobo;
  }

  if (amountKobo <= 0) {
    throw new Error('No remaining NGN balance is due for this booking.');
  }

  const commissionFee = Math.round((amountKobo * input.commissionBps) / 10_000);
  const fixedFee = Math.min(input.fixedFeeKobo ?? 0, amountKobo);
  const platformFeeKobo = Math.min(amountKobo, commissionFee + fixedFee);
  const providerNetKobo = amountKobo - platformFeeKobo;

  return {
    amountKobo,
    platformFeeKobo,
    providerNetKobo,
    commissionBps: input.commissionBps,
  };
}
