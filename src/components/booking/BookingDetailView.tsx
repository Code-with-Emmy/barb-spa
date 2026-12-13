'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import type { BookingDetailBundle } from '@/lib/repositories/booking-repository';
import {
  BOOKING_STATUS_LABELS,
  type MarketplaceBookingStatus,
} from '@/lib/booking/state-machine';
import { formatNairaFromKobo } from '@/lib/format/currency';
import { formatLagosDateTime } from '@/lib/booking/availability';

export function BookingDetailView({
  initialDetail,
  isProviderActor,
}: {
  initialDetail: BookingDetailBundle;
  isProviderActor: boolean;
}) {
  const [detail, setDetail] = useState(initialDetail);
  const [busy, setBusy] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  const b = detail.booking;
  const status = b.status as MarketplaceBookingStatus;
  const statusLabel = BOOKING_STATUS_LABELS[status] ?? b.status;

  async function refresh() {
    const res = await fetch(`/api/bookings/${b.id}`, { cache: 'no-store' });
    if (res.ok) {
      setDetail(await res.json());
    }
  }

  async function handleCustomerAction(action: 'accept_proposed_time' | 'cancel') {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/bookings/${b.id}/customer-action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, reason: reason || null }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Action failed.');
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update booking.');
    } finally {
      setBusy(false);
    }
  }

  async function handleProviderAction(
    action: 'accept' | 'decline' | 'complete' | 'no_show' | 'cancel',
  ) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/bookings/${b.id}/provider-action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, reason: reason || null }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Action failed.');
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update booking.');
    } finally {
      setBusy(false);
    }
  }

  async function handlePayNow(paymentKind: 'deposit' | 'full') {
    setBusy(true);
    setError(null);
    try {
      const idempotencyKey =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

      const res = await fetch('/api/payments/initialize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingId: b.id,
          paymentKind,
          idempotencyKey,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Unable to start Paystack checkout.');
      window.location.href = json.authorizationUrl;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start payment.');
      setBusy(false);
    }
  }

  const canCancel = [
    'held',
    'requested',
    'approved_pending_payment',
    'proposed_new_time',
    'confirmed',
  ].includes(status);

  return (
    <div className="discover-shell light min-h-screen bg-[var(--mainbg)] text-[var(--fonts-100)]">
      <div className="mx-auto max-w-4xl px-5 py-10 sm:px-8">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--lines)] pb-6">
          <div>
            <p className="text-xs uppercase tracking-[0.14em] text-[var(--fonts-64)]">
              Booking {b.booking_reference}
            </p>
            <h1 className="mt-1 text-3xl font-normal tracking-[-0.03em]">
              {detail.serviceName}
            </h1>
            <p className="mt-1 text-sm text-[var(--fonts-64)]">
              with{' '}
              <Link
                href={`/discover/${detail.providerSlug}`}
                className="font-medium text-[var(--fonts-100)] underline"
              >
                {detail.providerName}
              </Link>
            </p>
          </div>
          <span className="rounded-full bg-[var(--btn-bg)] px-4 py-2 text-xs font-semibold text-[var(--btn-ink)]">
            {statusLabel}
          </span>
        </div>

        {error && (
          <div role="alert" className="mb-6 rounded-2xl border border-red-400/50 bg-red-500/10 p-4 text-sm text-red-900">
            {error}
          </div>
        )}

        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-4 rounded-[1.5rem] border border-[var(--lines)] bg-[var(--card-surface)] p-6">
            <h2 className="text-lg font-medium">Appointment Details</h2>
            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-[var(--fonts-64)]">Date &amp; Time (WAT)</dt>
                <dd className="font-medium">{formatLagosDateTime(b.starts_at)}</dd>
              </div>
              {b.proposed_starts_at && (
                <div className="flex justify-between text-amber-800">
                  <dt>Proposed New Time</dt>
                  <dd className="font-medium">{formatLagosDateTime(b.proposed_starts_at)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-[var(--fonts-64)]">Mode</dt>
                <dd className="capitalize">{b.service_mode.replace('_', ' ')}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--fonts-64)]">Policy</dt>
                <dd className="capitalize">{b.cancellation_policy_snapshot.replace('_', ' ')}</dd>
              </div>
              <div className="flex justify-between border-t border-[var(--lines)] pt-3">
                <dt className="text-[var(--fonts-64)]">Service Price</dt>
                <dd>{formatNairaFromKobo(b.service_price_kobo)}</dd>
              </div>
              {b.travel_fee_kobo > 0 && (
                <div className="flex justify-between">
                  <dt className="text-[var(--fonts-64)]">Travel Fee</dt>
                  <dd>{formatNairaFromKobo(b.travel_fee_kobo)}</dd>
                </div>
              )}
              <div className="flex justify-between border-t border-[var(--lines)] pt-3 font-semibold">
                <dt>Total Due</dt>
                <dd>{formatNairaFromKobo(b.total_kobo)}</dd>
              </div>
            </dl>
          </div>

          <div className="space-y-4 rounded-[1.5rem] border border-[var(--lines)] bg-[var(--card-surface)] p-6">
            <h2 className="text-lg font-medium">Actions</h2>

            {!isProviderActor &&
              (status === 'held' || status === 'approved_pending_payment') && (
                <div className="space-y-2 rounded-xl bg-[var(--secondbg)] p-4">
                  <p className="text-xs text-[var(--fonts-64)]">
                    Complete NGN payment via Paystack to confirm your appointment.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {b.deposit_due_kobo > 0 && b.deposit_due_kobo < b.total_kobo && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handlePayNow('deposit')}
                        className="flex-1 rounded-full border border-[var(--lines)] bg-[var(--card-surface)] py-2.5 text-xs font-semibold cursor-pointer hover:border-[var(--accent)]"
                      >
                        Pay Deposit ({formatNairaFromKobo(b.deposit_due_kobo)})
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handlePayNow('full')}
                      className="flex-1 rounded-full bg-[var(--btn-bg)] py-2.5 text-xs font-semibold text-[var(--btn-ink)] border-0 cursor-pointer hover:bg-[var(--accent)]"
                    >
                      Pay Full ({formatNairaFromKobo(b.total_kobo)})
                    </button>
                  </div>
                </div>
              )}

            {status === 'proposed_new_time' && !isProviderActor && (
              <button
                type="button"
                disabled={busy}
                onClick={() => handleCustomerAction('accept_proposed_time')}
                className="w-full rounded-full bg-[var(--btn-bg)] py-2.5 text-xs font-semibold text-[var(--btn-ink)] border-0 cursor-pointer"
              >
                Accept Proposed Time
              </button>
            )}

            {isProviderActor && status === 'requested' && (
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleProviderAction('accept')}
                  className="flex-1 rounded-full bg-[var(--btn-bg)] py-2.5 text-xs font-semibold text-[var(--btn-ink)] border-0 cursor-pointer"
                >
                  Accept Request
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleProviderAction('decline')}
                  className="flex-1 rounded-full border border-[var(--lines)] py-2.5 text-xs font-medium cursor-pointer"
                >
                  Decline
                </button>
              </div>
            )}

            {canCancel && (
              <div className="space-y-2.5 border-t border-[var(--lines)] pt-3">
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Optional reason for cancellation..."
                  className="w-full rounded-xl border border-[var(--lines)] bg-[var(--mainbg)] px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    isProviderActor
                      ? handleProviderAction('cancel')
                      : handleCustomerAction('cancel')
                  }
                  className="w-full rounded-full border border-red-400/50 py-2 text-xs font-medium text-red-700 cursor-pointer hover:bg-red-500/10"
                >
                  Cancel Booking
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Status History Timeline */}
        <section className="mt-8 rounded-[1.5rem] border border-[var(--lines)] bg-[var(--secondbg)] p-6">
          <h2 className="text-lg font-medium">Status Timeline</h2>
          <ul className="mt-4 space-y-3 text-sm">
            {detail.history.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--card-surface)] px-4 py-3">
                <div>
                  <span className="font-medium capitalize">
                    {item.to_status.replace(/_/g, ' ')}
                  </span>
                  {item.reason && (
                    <span className="ml-2 text-xs text-[var(--fonts-64)]">
                      — {item.reason}
                    </span>
                  )}
                </div>
                <span className="text-xs text-[var(--fonts-64)]">
                  {formatLagosDateTime(item.created_at)} ({item.actor_role})
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
