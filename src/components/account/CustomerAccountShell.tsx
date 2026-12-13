'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import type { CustomerAccountBundle } from '@/lib/services/customer-service';
import { SignOutButton } from '@/components/auth/SignOutButton';
import { DiscoverSvgSprite } from '@/components/discover/DiscoverIcons';
import { formatNairaFromKobo } from '@/lib/format/currency';
import { formatLagosDateTime } from '@/lib/booking/availability';

type AccountTab = 'bookings' | 'payments' | 'favourites' | 'addresses' | 'notifications';

export function CustomerAccountShell({
  initialBundle,
  emailVerified,
  userEmail,
  error,
}: {
  initialBundle: CustomerAccountBundle;
  emailVerified: boolean;
  userEmail: string;
  error?: string;
}) {
  const [bundle, setBundle] = useState(initialBundle);
  const [tab, setTab] = useState<AccountTab>('bookings');
  const [ratingBookingId, setRatingBookingId] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [disputeBookingId, setDisputeBookingId] = useState<string | null>(null);
  const [disputeReason, setDisputeReason] = useState('service_quality');
  const [disputeDesc, setDisputeDesc] = useState('');

  // Address state
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrLine, setAddrLine] = useState('');
  const [addrArea, setAddrArea] = useState('Lekki Phase 1');

  // Notification prefs
  const [marketingOptIn, setMarketingOptIn] = useState(
    initialBundle.customerProfile?.marketing_opt_in ?? false,
  );
  const [smsOptIn, setSmsOptIn] = useState(
    initialBundle.customerProfile?.sms_opt_in ?? false,
  );
  const [whatsappOptIn, setWhatsappOptIn] = useState(
    initialBundle.customerProfile?.whatsapp_opt_in ?? true,
  );
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  async function handleSubmitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!ratingBookingId) return;
    setBusy(true);
    setErrMsg(null);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingId: ratingBookingId,
          rating,
          comment: comment || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Unable to submit review.');
      setBundle((prev) => ({
        ...prev,
        bookings: prev.bookings.map((item) =>
          item.booking.id === ratingBookingId
            ? { ...item, hasReview: true }
            : item,
        ),
      }));
      setRatingBookingId(null);
      setComment('');
      setStatusMsg('Thank you! Your verified review has been published.');
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Unable to submit review.');
    } finally {
      setBusy(false);
    }
  }

  async function handleOpenDispute(e: React.FormEvent) {
    e.preventDefault();
    if (!disputeBookingId) return;
    setBusy(true);
    setErrMsg(null);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/disputes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingId: disputeBookingId,
          reasonCategory: disputeReason,
          description: disputeDesc,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Unable to open support ticket.');
      setDisputeBookingId(null);
      setDisputeDesc('');
      setStatusMsg('Support dispute submitted. Our operations team will review it.');
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Unable to open dispute.');
    } finally {
      setBusy(false);
    }
  }

  async function handleRemoveFavourite(providerId: string) {
    setBusy(true);
    try {
      const res = await fetch('/api/favourites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ providerId }),
      });
      if (res.ok) {
        setBundle((prev) => ({
          ...prev,
          favourites: prev.favourites.filter((f) => f.providerId !== providerId),
        }));
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleAddAddress(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrMsg(null);
    try {
      const res = await fetch('/api/account/addresses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          label: addrLabel,
          addressLine: addrLine,
          area: addrArea,
          city: 'Lagos',
          state: 'Lagos',
          isDefault: bundle.addresses.length === 0,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Unable to add address.');
      setBundle((prev) => ({
        ...prev,
        addresses: [json.address, ...prev.addresses],
      }));
      setAddrLine('');
      setStatusMsg('Address saved.');
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Unable to save address.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSavePreferences(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrMsg(null);
    try {
      const res = await fetch('/api/account/preferences', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          marketingOptIn,
          smsOptIn,
          whatsappOptIn,
          reminderHoursBefore: 24,
        }),
      });
      if (!res.ok) throw new Error('Unable to save preferences.');
      setStatusMsg('Notification preferences updated.');
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Unable to save preferences.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDataRequest(kind: 'export' | 'deletion') {
    setBusy(true);
    setErrMsg(null);
    try {
      const res = await fetch('/api/account/data-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind }),
      });
      if (!res.ok) throw new Error('Unable to submit request.');
      setStatusMsg(
        kind === 'export'
          ? 'Data export request recorded.'
          : 'Account deletion request recorded for compliance review.',
      );
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="discover-shell light min-h-screen flex flex-col px-4 py-6 sm:px-8">
      <DiscoverSvgSprite />

      <header className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 text-[var(--fonts-100)] no-underline"
        >
          <svg className="h-8 w-8">
            <use href="#discover-logo" />
          </svg>
          <span className="text-lg font-medium tracking-[-0.03em]">Barb Spa</span>
        </Link>
        <div className="flex items-center gap-3">
          <Link
            href="/discover"
            className="rounded-full bg-[var(--btn-bg)] px-4 py-2 text-xs font-semibold text-[var(--btn-ink)] no-underline hover:bg-[var(--accent)]"
          >
            Browse Marketplace
          </Link>
          <SignOutButton
            className="rounded-full border border-[var(--fonts-20)] px-4 py-2 text-xs font-medium text-[var(--fonts-100)] hover:border-[var(--accent)] disabled:opacity-60"
            showIcon={false}
          />
        </div>
      </header>

      <main className="mx-auto my-8 w-full max-w-5xl space-y-6">
        <div className="rounded-[2rem] border border-[var(--lines)] bg-[var(--secondbg)] p-6 sm:p-8">
          <p className="text-xs uppercase tracking-[0.14em] text-[var(--fonts-64)]">
            Customer Account
          </p>
          <h1 className="mt-1 text-2xl font-medium sm:text-3xl">
            {bundle.profile?.full_name ?? userEmail}
          </h1>
          <p className="mt-1 text-xs text-[var(--fonts-64)]">{userEmail}</p>
        </div>

        {error === 'forbidden' && (
          <div className="rounded-2xl bg-red-500/10 p-4 text-sm text-red-700">
            You do not have permission to open that area.
          </div>
        )}

        {!emailVerified && (
          <div className="rounded-2xl border border-[var(--lines)] bg-[var(--secondbg)] p-4 text-sm text-[var(--fonts-64)]">
            Your email address is not verified yet.{' '}
            <Link
              href={`/auth/verify-email?email=${encodeURIComponent(userEmail)}`}
              className="font-medium text-[var(--fonts-100)] underline underline-offset-4"
            >
              Verify your email
            </Link>
          </div>
        )}

        {errMsg && (
          <div role="alert" className="rounded-2xl border border-red-400/50 bg-red-500/10 p-4 text-sm text-red-900">
            {errMsg}
          </div>
        )}
        {statusMsg && (
          <div role="status" className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-emerald-950">
            {statusMsg}
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-2">
          {(
            [
              ['bookings', `Bookings (${bundle.bookings.length})`],
              ['payments', `Receipts (${bundle.payments.length})`],
              ['favourites', `Saved (${bundle.favourites.length})`],
              ['addresses', `Addresses (${bundle.addresses.length})`],
              ['notifications', `Notifications & Privacy`],
            ] as [AccountTab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-medium border cursor-pointer ${
                tab === id
                  ? 'border-transparent bg-[var(--btn-bg)] text-[var(--btn-ink)]'
                  : 'border-[var(--lines)] bg-[var(--secondbg)] text-[var(--fonts-64)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'bookings' && (
          <div className="space-y-4">
            {bundle.bookings.length === 0 ? (
              <div className="rounded-2xl border border-[var(--lines)] bg-[var(--card-surface)] p-8 text-center">
                <p className="text-sm text-[var(--fonts-64)]">No bookings yet.</p>
                <Link
                  href="/discover"
                  className="mt-4 inline-flex rounded-full bg-[var(--btn-bg)] px-5 py-2.5 text-xs font-semibold text-[var(--btn-ink)] no-underline"
                >
                  Find a Barber or Spa
                </Link>
              </div>
            ) : (
              bundle.bookings.map((item) => (
                <div
                  key={item.booking.id}
                  className="rounded-2xl border border-[var(--lines)] bg-[var(--card-surface)] p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-[var(--fonts-64)]">
                        {item.booking.booking_reference} · {formatLagosDateTime(item.booking.starts_at)}
                      </p>
                      <h2 className="mt-0.5 text-lg font-medium">{item.serviceName}</h2>
                      <p className="text-xs text-[var(--fonts-64)]">{item.providerName}</p>
                    </div>
                    <span className="rounded-full bg-[var(--secondbg)] px-3 py-1 text-xs font-medium capitalize">
                      {item.booking.status.replace(/_/g, ' ')}
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link
                      href={`/bookings/${item.booking.id}`}
                      className="rounded-full border border-[var(--lines)] px-4 py-1.5 text-xs font-medium text-[var(--fonts-100)] no-underline"
                    >
                      Manage Booking
                    </Link>
                    {item.providerSlug && (
                      <Link
                        href={`/book/new?provider=${encodeURIComponent(item.providerSlug)}&service=${encodeURIComponent(item.booking.service_id)}`}
                        className="rounded-full bg-[var(--btn-bg)] px-4 py-1.5 text-xs font-semibold text-[var(--btn-ink)] no-underline"
                      >
                        Rebook
                      </Link>
                    )}
                    {item.booking.status === 'completed' && !item.hasReview && (
                      <button
                        type="button"
                        onClick={() => setRatingBookingId(item.booking.id)}
                        className="rounded-full border border-[var(--accent)] px-4 py-1.5 text-xs font-medium cursor-pointer"
                      >
                        Leave Review
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setDisputeBookingId(item.booking.id)}
                      className="rounded-full border border-[var(--lines)] px-4 py-1.5 text-xs text-[var(--fonts-64)] cursor-pointer"
                    >
                      Report Issue
                    </button>
                  </div>
                </div>
              ))
            )}

            {ratingBookingId && (
              <form onSubmit={handleSubmitReview} className="space-y-3 rounded-2xl border border-[var(--lines)] bg-[var(--secondbg)] p-5">
                <h3 className="font-medium">Leave a Verified Review</h3>
                <label className="block text-xs">
                  Rating (1–5)
                  <select
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-[var(--lines)] bg-[var(--mainbg)] px-3 py-2 text-sm"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>
                        {n} Star{n > 1 ? 's' : ''}
                      </option>
                    ))}
                  </select>
                </label>
                <textarea
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share your experience..."
                  className="w-full rounded-xl border border-[var(--lines)] bg-[var(--mainbg)] px-3 py-2 text-sm"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={busy}
                    className="rounded-full bg-[var(--btn-bg)] px-5 py-2 text-xs font-semibold text-[var(--btn-ink)] border-0 cursor-pointer"
                  >
                    Submit Review
                  </button>
                  <button
                    type="button"
                    onClick={() => setRatingBookingId(null)}
                    className="rounded-full border border-[var(--lines)] px-4 py-2 text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {disputeBookingId && (
              <form onSubmit={handleOpenDispute} className="space-y-3 rounded-2xl border border-[var(--lines)] bg-[var(--secondbg)] p-5">
                <h3 className="font-medium">Open Support Dispute</h3>
                <select
                  value={disputeReason}
                  onChange={(e) => setDisputeReason(e.target.value)}
                  className="w-full rounded-xl border border-[var(--lines)] bg-[var(--mainbg)] px-3 py-2 text-sm"
                >
                  <option value="service_quality">Service Quality</option>
                  <option value="no_show">Provider No-Show</option>
                  <option value="payment_issue">Payment / Refund Issue</option>
                  <option value="safety">Safety Concern</option>
                  <option value="other">Other</option>
                </select>
                <textarea
                  rows={3}
                  required
                  value={disputeDesc}
                  onChange={(e) => setDisputeDesc(e.target.value)}
                  placeholder="Describe what happened..."
                  className="w-full rounded-xl border border-[var(--lines)] bg-[var(--mainbg)] px-3 py-2 text-sm"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={busy}
                    className="rounded-full bg-[var(--btn-bg)] px-5 py-2 text-xs font-semibold text-[var(--btn-ink)] border-0 cursor-pointer"
                  >
                    Submit Support Request
                  </button>
                  <button
                    type="button"
                    onClick={() => setDisputeBookingId(null)}
                    className="rounded-full border border-[var(--lines)] px-4 py-2 text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {tab === 'payments' && (
          <div className="rounded-2xl border border-[var(--lines)] bg-[var(--card-surface)] p-6">
            <h2 className="text-lg font-medium">Payment Receipts</h2>
            {bundle.payments.length === 0 ? (
              <p className="mt-3 text-sm text-[var(--fonts-64)]">No payments recorded yet.</p>
            ) : (
              <ul className="mt-4 divide-y divide-[var(--lines)] text-sm">
                {bundle.payments.map((p) => (
                  <li key={p.id} className="flex flex-wrap justify-between gap-2 py-3">
                    <div>
                      <p className="font-medium">{p.reference}</p>
                      <p className="text-xs text-[var(--fonts-64)] capitalize">
                        {p.payment_kind} · {p.status}
                      </p>
                    </div>
                    <span className="font-semibold">{formatNairaFromKobo(p.amount_kobo)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {tab === 'favourites' && (
          <div className="rounded-2xl border border-[var(--lines)] bg-[var(--card-surface)] p-6">
            <h2 className="text-lg font-medium">Saved Barbers &amp; Spas</h2>
            {bundle.favourites.length === 0 ? (
              <p className="mt-3 text-sm text-[var(--fonts-64)]">No saved providers yet.</p>
            ) : (
              <ul className="mt-4 space-y-3 text-sm">
                {bundle.favourites.map((f) => (
                  <li key={f.id} className="flex items-center justify-between rounded-xl bg-[var(--secondbg)] px-4 py-3">
                    <Link href={`/discover/${f.slug}`} className="font-medium text-[var(--fonts-100)] underline">
                      {f.displayName}
                    </Link>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleRemoveFavourite(f.providerId)}
                      className="text-xs text-[var(--fonts-64)] cursor-pointer"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {tab === 'addresses' && (
          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-[var(--lines)] bg-[var(--card-surface)] p-6">
              <h2 className="text-lg font-medium">Saved Lagos Addresses</h2>
              <ul className="mt-4 space-y-2.5 text-sm">
                {bundle.addresses.map((a) => (
                  <li key={a.id} className="rounded-xl bg-[var(--secondbg)] p-3">
                    <p className="font-medium">{a.label}</p>
                    <p className="text-xs text-[var(--fonts-64)]">
                      {a.address_line}, {a.area}, {a.city}
                    </p>
                  </li>
                ))}
              </ul>
            </div>

            <form onSubmit={handleAddAddress} className="space-y-3 rounded-2xl border border-[var(--lines)] bg-[var(--card-surface)] p-6">
              <h2 className="text-lg font-medium">Add Home-Service Address</h2>
              <input
                type="text"
                required
                value={addrLabel}
                onChange={(e) => setAddrLabel(e.target.value)}
                placeholder="Label (Home, Office)"
                className="w-full rounded-xl border border-[var(--lines)] bg-[var(--mainbg)] px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                value={addrLine}
                onChange={(e) => setAddrLine(e.target.value)}
                placeholder="Street address"
                className="w-full rounded-xl border border-[var(--lines)] bg-[var(--mainbg)] px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                value={addrArea}
                onChange={(e) => setAddrArea(e.target.value)}
                placeholder="Lagos Area (e.g. Lekki Phase 1)"
                className="w-full rounded-xl border border-[var(--lines)] bg-[var(--mainbg)] px-3 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={busy}
                className="rounded-full bg-[var(--btn-bg)] px-5 py-2 text-xs font-semibold text-[var(--btn-ink)] border-0 cursor-pointer"
              >
                Save Address
              </button>
            </form>
          </div>
        )}

        {tab === 'notifications' && (
          <div className="grid gap-6 md:grid-cols-2">
            <form onSubmit={handleSavePreferences} className="space-y-4 rounded-2xl border border-[var(--lines)] bg-[var(--card-surface)] p-6">
              <h2 className="text-lg font-medium">Notification Consent &amp; Channels</h2>
              <label className="flex items-center gap-2.5 text-sm">
                <input
                  type="checkbox"
                  checked={whatsappOptIn}
                  onChange={(e) => setWhatsappOptIn(e.target.checked)}
                />
                <span>WhatsApp booking reminders</span>
              </label>
              <label className="flex items-center gap-2.5 text-sm">
                <input
                  type="checkbox"
                  checked={smsOptIn}
                  onChange={(e) => setSmsOptIn(e.target.checked)}
                />
                <span>SMS reminders</span>
              </label>
              <label className="flex items-center gap-2.5 text-sm">
                <input
                  type="checkbox"
                  checked={marketingOptIn}
                  onChange={(e) => setMarketingOptIn(e.target.checked)}
                />
                <span>Promotional offers &amp; non-transactional updates</span>
              </label>
              <button
                type="submit"
                disabled={busy}
                className="rounded-full bg-[var(--btn-bg)] px-5 py-2.5 text-xs font-semibold text-[var(--btn-ink)] border-0 cursor-pointer"
              >
                Save Preferences
              </button>

              <div className="border-t border-[var(--lines)] pt-4 space-y-2">
                <p className="text-xs font-medium text-[var(--fonts-64)]">Privacy &amp; Data Requests</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDataRequest('export')}
                    className="rounded-full border border-[var(--lines)] px-4 py-1.5 text-xs cursor-pointer"
                  >
                    Request Data Export
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDataRequest('deletion')}
                    className="rounded-full border border-red-400/50 px-4 py-1.5 text-xs text-red-700 cursor-pointer"
                  >
                    Request Account Deletion
                  </button>
                </div>
              </div>
            </form>

            <div className="rounded-2xl border border-[var(--lines)] bg-[var(--card-surface)] p-6">
              <h2 className="text-lg font-medium">In-App Inbox</h2>
              {bundle.notifications.length === 0 ? (
                <p className="mt-3 text-sm text-[var(--fonts-64)]">No notifications yet.</p>
              ) : (
                <ul className="mt-4 space-y-2.5 text-sm">
                  {bundle.notifications.map((n) => (
                    <li key={n.id} className="rounded-xl bg-[var(--secondbg)] p-3">
                      <p className="font-medium">{n.title}</p>
                      <p className="text-xs text-[var(--fonts-64)]">{n.body}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
