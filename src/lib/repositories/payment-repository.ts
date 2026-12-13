import 'server-only';

import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { computePaymentBreakdown, type PaymentKind } from '@/lib/payments/pricing';
import {
  initializePaystackTransaction,
  isPaystackConfigured,
  verifyPaystackTransaction,
} from '@/lib/payments/paystack';
import { nairaToKobo } from '@/lib/format/currency';
import type { Database } from '@/types/database';

export type PaymentRow = Database['public']['Tables']['payments']['Row'];
export type LedgerEntryRow = Database['public']['Tables']['ledger_entries']['Row'];
export type PayoutRow = Database['public']['Tables']['payouts']['Row'];
export type BankAccountRow =
  Database['public']['Tables']['provider_bank_accounts']['Row'];

export type ProviderEarningsSummary = {
  configured: boolean;
  grossEarningsKobo: number;
  platformFeesKobo: number;
  refundsDebitKobo: number;
  payoutsPaidKobo: number;
  availableBalanceKobo: number;
  ledgerEntries: LedgerEntryRow[];
  payouts: PayoutRow[];
  bankAccounts: BankAccountRow[];
};

export async function initializeBookingPayment(input: {
  customerId: string;
  customerEmail: string;
  bookingId: string;
  paymentKind: PaymentKind;
  idempotencyKey?: string;
  callbackBaseUrl: string;
}): Promise<{ payment: PaymentRow; authorizationUrl: string }> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured in this environment.');
  }
  if (!isPaystackConfigured()) {
    throw new Error(
      'PAYSTACK_NOT_CONFIGURED: Online NGN payments require PAYSTACK_SECRET_KEY to be configured.',
    );
  }

  const admin = createAdminSupabaseClient();

  if (input.idempotencyKey) {
    const { data: existing } = await admin
      .from('payments')
      .select('*')
      .eq('booking_id', input.bookingId)
      .eq('idempotency_key', input.idempotencyKey)
      .maybeSingle();

    if (existing?.authorization_url) {
      return { payment: existing, authorizationUrl: existing.authorization_url };
    }
  }

  const { data: booking } = await admin
    .from('bookings')
    .select('*')
    .eq('id', input.bookingId)
    .maybeSingle();

  if (!booking || booking.customer_id !== input.customerId) {
    throw new Error('Booking not found for this customer.');
  }

  if (!['held', 'approved_pending_payment'].includes(booking.status)) {
    throw new Error('This booking is not awaiting payment.');
  }

  const { data: succeededPayments } = await admin
    .from('payments')
    .select('amount_kobo')
    .eq('booking_id', booking.id)
    .eq('status', 'succeeded');

  const alreadyPaidKobo = (succeededPayments ?? []).reduce(
    (sum, row) => sum + Number(row.amount_kobo),
    0,
  );

  const { data: feeRule } = await admin
    .from('platform_fee_rules')
    .select('commission_bps, fixed_fee_kobo')
    .eq('is_active', true)
    .order('effective_from', { ascending: false })
    .limit(1)
    .maybeSingle();

  const breakdown = computePaymentBreakdown({
    totalKobo: Number(booking.total_kobo),
    depositDueKobo: Number(booking.deposit_due_kobo),
    alreadyPaidKobo,
    paymentKind: input.paymentKind,
    commissionBps: feeRule?.commission_bps ?? 1000,
    fixedFeeKobo: Number(feeRule?.fixed_fee_kobo ?? 0),
  });

  const reference = `BSPAY-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  const callbackUrl = `${input.callbackBaseUrl.replace(/\/+$/, '')}/bookings/${booking.id}/payment-status?reference=${encodeURIComponent(reference)}`;

  const paystack = await initializePaystackTransaction({
    email: input.customerEmail,
    amountKobo: breakdown.amountKobo,
    reference,
    callbackUrl,
    metadata: {
      booking_id: booking.id,
      booking_reference: booking.booking_reference,
      payment_kind: input.paymentKind,
    },
  });

  const { data: payment, error } = await admin
    .from('payments')
    .insert({
      booking_id: booking.id,
      customer_id: booking.customer_id,
      provider_id: booking.provider_id,
      reference,
      idempotency_key: input.idempotencyKey ?? null,
      payment_kind: input.paymentKind,
      currency: 'NGN',
      amount_kobo: breakdown.amountKobo,
      platform_fee_kobo: breakdown.platformFeeKobo,
      provider_net_kobo: breakdown.providerNetKobo,
      commission_bps_snapshot: breakdown.commissionBps,
      gateway: 'paystack',
      gateway_access_code: paystack.accessCode,
      authorization_url: paystack.authorizationUrl,
      status: 'pending',
    })
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return { payment, authorizationUrl: paystack.authorizationUrl };
}

export async function confirmPaymentByServerVerification(
  reference: string,
): Promise<{ status: string; payment: PaymentRow | null }> {
  if (!isSupabaseConfigured || !isPaystackConfigured()) {
    throw new Error('Payment verification is not configured.');
  }

  const admin = createAdminSupabaseClient();
  const { data: existing } = await admin
    .from('payments')
    .select('*')
    .eq('reference', reference)
    .maybeSingle();

  if (!existing) {
    throw new Error('Payment reference not found.');
  }

  if (existing.status === 'succeeded') {
    return { status: 'succeeded', payment: existing };
  }

  const verified = await verifyPaystackTransaction(reference);

  if (verified.status === 'success') {
    const { data: confirmed, error } = await admin.rpc(
      'confirm_payment_and_booking',
      {
        p_reference: verified.reference,
        p_amount_kobo: verified.amountKobo,
        p_currency: verified.currency,
        p_event_id: `verify:${verified.id}`,
        p_event_type: 'transaction.verify',
        p_raw_payload: verified as unknown as Record<string, unknown>,
      },
    );
    if (error) {
      throw new Error(error.message);
    }
    return { status: 'succeeded', payment: confirmed };
  }

  if (verified.status === 'failed' || verified.status === 'abandoned') {
    const { data: failed } = await admin.rpc(
      'mark_payment_failed_and_release',
      {
        p_reference: reference,
        p_status: verified.status,
        p_reason: verified.gatewayResponse ?? 'Payment did not succeed',
      },
    );
    return { status: verified.status, payment: failed };
  }

  return { status: verified.status || 'pending', payment: existing };
}

export async function confirmWebhookEvent(input: {
  reference: string;
  amountKobo: number;
  currency: string;
  eventId: string;
  eventType: string;
  rawPayload: Record<string, unknown>;
  succeeded: boolean;
  failureReason?: string | null;
}) {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured.');
  }
  const admin = createAdminSupabaseClient();

  if (input.succeeded) {
    const { data, error } = await admin.rpc('confirm_payment_and_booking', {
      p_reference: input.reference,
      p_amount_kobo: input.amountKobo,
      p_currency: input.currency,
      p_event_id: input.eventId,
      p_event_type: input.eventType,
      p_raw_payload: input.rawPayload,
    });
    if (error) throw new Error(error.message);
    return data;
  }

  const { data, error } = await admin.rpc('mark_payment_failed_and_release', {
    p_reference: input.reference,
    p_status: 'failed',
    p_reason: input.failureReason ?? 'Charge failed at gateway',
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function getProviderEarningsSummary(
  providerId: string,
): Promise<ProviderEarningsSummary> {
  if (!isSupabaseConfigured) {
    return {
      configured: false,
      grossEarningsKobo: 0,
      platformFeesKobo: 0,
      refundsDebitKobo: 0,
      payoutsPaidKobo: 0,
      availableBalanceKobo: 0,
      ledgerEntries: [],
      payouts: [],
      bankAccounts: [],
    };
  }

  const supabase = await createServerSupabaseClient();
  const [ledgerRes, payoutsRes, bankRes] = await Promise.all([
    supabase
      .from('ledger_entries')
      .select('*')
      .eq('provider_id', providerId)
      .order('created_at', { ascending: false })
      .limit(100),
    supabase
      .from('payouts')
      .select('*')
      .eq('provider_id', providerId)
      .order('created_at', { ascending: false })
      .limit(50),
    supabase
      .from('provider_bank_accounts')
      .select('*')
      .eq('provider_id', providerId)
      .order('is_primary', { ascending: false }),
  ]);

  const entries = ledgerRes.data ?? [];
  let grossEarningsKobo = 0;
  let platformFeesKobo = 0;
  let refundsDebitKobo = 0;
  let payoutsPaidKobo = 0;

  for (const e of entries) {
    const amt = Number(e.amount_kobo);
    if (e.entry_type === 'provider_payable') grossEarningsKobo += amt;
    if (e.entry_type === 'platform_commission') platformFeesKobo += amt;
    if (e.entry_type === 'refund_debit') refundsDebitKobo += amt;
    if (e.entry_type === 'payout_debit') payoutsPaidKobo += amt;
  }

  return {
    configured: true,
    grossEarningsKobo,
    platformFeesKobo,
    refundsDebitKobo,
    payoutsPaidKobo,
    availableBalanceKobo: Math.max(
      0,
      grossEarningsKobo - refundsDebitKobo - payoutsPaidKobo,
    ),
    ledgerEntries: entries,
    payouts: payoutsRes.data ?? [],
    bankAccounts: bankRes.data ?? [],
  };
}

export async function saveProviderBankAccount(input: {
  providerId: string;
  bankName: string;
  bankCode: string;
  accountNumber: string;
  accountName: string;
}): Promise<BankAccountRow> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured.');
  }

  const supabase = await createServerSupabaseClient();
  const last4 = input.accountNumber.slice(-4);

  const { data, error } = await supabase
    .from('provider_bank_accounts')
    .insert({
      provider_id: input.providerId,
      bank_name: input.bankName,
      bank_code: input.bankCode,
      account_number_last4: last4,
      account_name: input.accountName,
      is_primary: true,
      is_verified: false,
    })
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function issueAdminRefund(input: {
  paymentId: string;
  amountNgn: number;
  reason: string;
  actorId: string;
}) {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured.');
  }
  const admin = createAdminSupabaseClient();
  const { data, error } = await admin.rpc('record_payment_refund', {
    p_payment_id: input.paymentId,
    p_amount_kobo: nairaToKobo(input.amountNgn),
    p_reason: input.reason,
    p_actor_id: input.actorId,
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function reconcilePendingPaymentsJob(): Promise<{
  checked: number;
  confirmed: number;
  mismatches: string[];
}> {
  if (!isSupabaseConfigured || !isPaystackConfigured()) {
    return { checked: 0, confirmed: 0, mismatches: [] };
  }

  const admin = createAdminSupabaseClient();
  const { data: pending } = await admin
    .from('payments')
    .select('reference')
    .in('status', ['initialized', 'pending'])
    .limit(50);

  let confirmed = 0;
  const mismatches: string[] = [];

  for (const row of pending ?? []) {
    try {
      const result = await confirmPaymentByServerVerification(row.reference);
      if (result.status === 'succeeded') confirmed += 1;
    } catch (err) {
      mismatches.push(
        `${row.reference}: ${err instanceof Error ? err.message : 'error'}`,
      );
    }
  }

  return {
    checked: pending?.length ?? 0,
    confirmed,
    mismatches,
  };
}
