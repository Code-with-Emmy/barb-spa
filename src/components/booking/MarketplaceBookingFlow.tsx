'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { DiscoveryProviderProfile } from '@/lib/repositories/discovery-repository';
import { formatNairaFromKobo } from '@/lib/format/currency';
import type { GeneratedSlot } from '@/lib/booking/availability';

function getTodayLagosDate(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Lagos',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function MarketplaceBookingFlow({
  provider,
  initialServiceId,
  isAuthenticated,
}: {
  provider: DiscoveryProviderProfile;
  initialServiceId?: string;
  isAuthenticated: boolean;
}) {
  const router = useRouter();
  const [serviceId, setServiceId] = useState(
    initialServiceId && provider.services.some((s) => s.id === initialServiceId)
      ? initialServiceId
      : provider.services[0]?.id ?? '',
  );

  const selectedService =
    provider.services.find((s) => s.id === serviceId) ?? provider.services[0];

  const [mode, setMode] = useState<'in_store' | 'at_home'>(
    selectedService?.isInStore ? 'in_store' : 'at_home',
  );
  const [locationId, setLocationId] = useState(
    provider.locations.find((l) => l.isPrimary)?.id ?? provider.locations[0]?.id ?? '',
  );
  const [serviceAreaId, setServiceAreaId] = useState(
    provider.serviceAreas[0]?.id ?? '',
  );
  const [date, setDate] = useState(getTodayLagosDate);
  const [slots, setSlots] = useState<GeneratedSlot[]>([]);
  const [loadedKey, setLoadedKey] = useState('');
  const [selectedSlot, setSelectedSlot] = useState<GeneratedSlot | null>(null);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const effectiveMode: 'in_store' | 'at_home' =
    selectedService &&
    mode === 'in_store' &&
    !selectedService.isInStore &&
    selectedService.isAtHome
      ? 'at_home'
      : selectedService &&
          mode === 'at_home' &&
          !selectedService.isAtHome &&
          selectedService.isInStore
        ? 'in_store'
        : mode;

  const currentKey = `${serviceId}:${date}`;
  const loadingSlots = Boolean(serviceId && date && loadedKey !== currentKey);

  useEffect(() => {
    if (!serviceId || !date) return;
    let active = true;
    const reqKey = `${serviceId}:${date}`;

    fetch(
      `/api/availability?providerId=${encodeURIComponent(provider.id)}&serviceId=${encodeURIComponent(serviceId)}&date=${encodeURIComponent(date)}`,
      { cache: 'no-store' },
    )
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setSlots(Array.isArray(data.slots) ? data.slots : []);
        setSelectedSlot(null);
        setLoadedKey(reqKey);
      })
      .catch(() => {
        if (!active) return;
        setSlots([]);
        setSelectedSlot(null);
        setLoadedKey(reqKey);
      });

    return () => {
      active = false;
    };
  }, [provider.id, serviceId, date]);

  const servicePriceKobo =
    effectiveMode === 'in_store'
      ? selectedService?.inStorePriceKobo ?? 0
      : selectedService?.atHomePriceKobo ?? 0;
  const selectedArea = provider.serviceAreas.find((a) => a.id === serviceAreaId);
  const travelFeeKobo =
    effectiveMode === 'at_home'
      ? selectedArea?.travelFeeKobo ?? selectedService?.atHomeTravelFeeKobo ?? 0
      : 0;
  const totalKobo = servicePriceKobo + travelFeeKobo;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedService || !selectedSlot) return;

    if (!isAuthenticated) {
      const nextUrl = `/book/new?provider=${encodeURIComponent(provider.slug)}&service=${encodeURIComponent(selectedService.id)}`;
      router.push(`/auth/login?next=${encodeURIComponent(nextUrl)}`);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const idempotencyKey =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          providerId: provider.id,
          serviceId: selectedService.id,
          serviceMode: effectiveMode,
          startsAt: selectedSlot.startsAt,
          endsAt: selectedSlot.endsAt,
          locationId: effectiveMode === 'in_store' && locationId ? locationId : null,
          serviceAreaId: effectiveMode === 'at_home' && serviceAreaId ? serviceAreaId : null,
          idempotencyKey,
          customerNotes: notes || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Unable to reserve slot.');
      }
      router.push(`/bookings/${json.booking.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create booking.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="discover-shell light min-h-screen bg-[var(--mainbg)] text-[var(--fonts-100)]">
      <div className="mx-auto max-w-4xl px-5 py-10 sm:px-8">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--lines)] pb-6">
          <div>
            <Link
              href={`/discover/${provider.slug}`}
              className="text-xs font-medium text-[var(--fonts-64)] no-underline hover:text-[var(--fonts-100)]"
            >
              ← Back to {provider.displayName}
            </Link>
            <h1 className="mt-2 text-3xl font-normal tracking-[-0.03em]">
              Reserve with <span className="it">{provider.displayName}</span>
            </h1>
          </div>
          <span className="rounded-full bg-[var(--secondbg)] px-4 py-1.5 text-xs font-medium">
            Times shown in Africa/Lagos (WAT)
          </span>
        </div>

        {error && (
          <div role="alert" className="mb-6 rounded-2xl border border-red-400/50 bg-red-500/10 p-4 text-sm text-red-900">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            {/* 1. Service */}
            <div className="rounded-[1.5rem] border border-[var(--lines)] bg-[var(--card-surface)] p-5">
              <label className="block text-xs font-medium uppercase tracking-[0.12em] text-[var(--fonts-64)]">
                1. Choose Service
                <select
                  value={serviceId}
                  onChange={(e) => setServiceId(e.target.value)}
                  className="mt-2 w-full rounded-xl border border-[var(--lines)] bg-[var(--mainbg)] px-3.5 py-2.5 text-sm text-[var(--fonts-100)]"
                >
                  {provider.services.map((svc) => (
                    <option key={svc.id} value={svc.id}>
                      {svc.name} ({svc.durationMinutes} min ·{' '}
                      {svc.bookingMode === 'instant' ? 'Instant Hold' : 'Approval Request'})
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {/* 2. Mode & Location */}
            <div className="space-y-4 rounded-[1.5rem] border border-[var(--lines)] bg-[var(--card-surface)] p-5">
              <p className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--fonts-64)]">
                2. Service Mode &amp; Location
              </p>
              <div className="flex gap-3">
                {selectedService?.isInStore && (
                  <button
                    type="button"
                    onClick={() => setMode('in_store')}
                    className={`flex-1 rounded-xl border py-2.5 text-xs font-medium cursor-pointer ${
                      effectiveMode === 'in_store'
                        ? 'border-transparent bg-[var(--btn-bg)] text-[var(--btn-ink)]'
                        : 'border-[var(--lines)] bg-[var(--secondbg)]'
                    }`}
                  >
                    In-Store ({formatNairaFromKobo(selectedService.inStorePriceKobo)})
                  </button>
                )}
                {selectedService?.isAtHome && (
                  <button
                    type="button"
                    onClick={() => setMode('at_home')}
                    className={`flex-1 rounded-xl border py-2.5 text-xs font-medium cursor-pointer ${
                      effectiveMode === 'at_home'
                        ? 'border-transparent bg-[var(--btn-bg)] text-[var(--btn-ink)]'
                        : 'border-[var(--lines)] bg-[var(--secondbg)]'
                    }`}
                  >
                    At-Home ({formatNairaFromKobo(selectedService.atHomePriceKobo)})
                  </button>
                )}
              </div>

              {effectiveMode === 'in_store' && provider.locations.length > 0 && (
                <label className="block text-xs font-medium">
                  Studio Location
                  <select
                    value={locationId}
                    onChange={(e) => setLocationId(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[var(--lines)] bg-[var(--mainbg)] px-3.5 py-2.5 text-sm"
                  >
                    {provider.locations.map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.name} — {loc.area}, {loc.city}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              {effectiveMode === 'at_home' && provider.serviceAreas.length > 0 && (
                <label className="block text-xs font-medium">
                  Lagos Home-Service Area
                  <select
                    value={serviceAreaId}
                    onChange={(e) => setServiceAreaId(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[var(--lines)] bg-[var(--mainbg)] px-3.5 py-2.5 text-sm"
                  >
                    {provider.serviceAreas.map((area) => (
                      <option key={area.id} value={area.id}>
                        {area.area}, {area.city} (+{formatNairaFromKobo(area.travelFeeKobo)} travel)
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>

            {/* 3. Date & Slot */}
            <div className="space-y-4 rounded-[1.5rem] border border-[var(--lines)] bg-[var(--card-surface)] p-5">
              <label className="block text-xs font-medium uppercase tracking-[0.12em] text-[var(--fonts-64)]">
                3. Date &amp; Available Slots (WAT)
                <input
                  type="date"
                  value={date}
                  min={getTodayLagosDate()}
                  onChange={(e) => setDate(e.target.value)}
                  className="mt-2 w-full rounded-xl border border-[var(--lines)] bg-[var(--mainbg)] px-3.5 py-2.5 text-sm text-[var(--fonts-100)]"
                />
              </label>

              {loadingSlots ? (
                <p className="text-xs text-[var(--fonts-64)]">Checking live availability...</p>
              ) : slots.length === 0 ? (
                <p className="rounded-xl bg-[var(--secondbg)] p-3 text-xs text-[var(--fonts-64)]">
                  No open slots on this date. Try another day.
                </p>
              ) : (
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {slots.map((slot) => {
                    const active = selectedSlot?.startsAt === slot.startsAt;
                    return (
                      <button
                        key={slot.startsAt}
                        type="button"
                        onClick={() => setSelectedSlot(slot)}
                        className={`rounded-xl border px-3 py-2 text-xs font-medium cursor-pointer transition-colors ${
                          active
                            ? 'border-transparent bg-[var(--btn-bg)] text-[var(--btn-ink)]'
                            : 'border-[var(--lines)] bg-[var(--mainbg)] hover:border-[var(--accent)]'
                        }`}
                      >
                        {slot.labelLagos}
                      </button>
                    );
                  })}
                </div>
              )}

              <label className="block text-xs font-medium">
                Notes for Provider (optional)
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Preferred style, skin sensitivity, or gate instructions..."
                  className="mt-1.5 w-full rounded-xl border border-[var(--lines)] bg-[var(--mainbg)] px-3.5 py-2.5 text-sm"
                />
              </label>
            </div>
          </div>

          {/* Summary Sidebar */}
          <aside className="lg:col-span-5">
            <div className="sticky top-6 rounded-[1.75rem] border border-[var(--lines)] bg-[var(--secondbg)] p-6">
              <h2 className="text-lg font-medium">Booking Summary</h2>
              <dl className="mt-4 space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-[var(--fonts-64)]">Service</dt>
                  <dd className="font-medium">{selectedService?.name ?? '—'}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[var(--fonts-64)]">Flow</dt>
                  <dd className="font-medium capitalize">
                    {selectedService?.bookingMode === 'instant'
                      ? 'Instant Hold (15m)'
                      : 'Provider Approval Request'}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[var(--fonts-64)]">Selected Time</dt>
                  <dd className="font-medium">
                    {selectedSlot ? `${date} · ${selectedSlot.labelLagos}` : 'Select a slot'}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-[var(--lines)] pt-3">
                  <dt className="text-[var(--fonts-64)]">Service Price</dt>
                  <dd>{formatNairaFromKobo(servicePriceKobo)}</dd>
                </div>
                {travelFeeKobo > 0 && (
                  <div className="flex justify-between">
                    <dt className="text-[var(--fonts-64)]">Travel Fee</dt>
                    <dd>{formatNairaFromKobo(travelFeeKobo)}</dd>
                  </div>
                )}
                <div className="flex justify-between border-t border-[var(--lines)] pt-3 text-base font-semibold">
                  <dt>Total</dt>
                  <dd>{formatNairaFromKobo(totalKobo)}</dd>
                </div>
              </dl>

              <p className="mt-4 rounded-xl bg-[var(--mainbg)] p-3 text-xs text-[var(--fonts-64)]">
                Online checkout activates in Phase 6. Submitting now creates a server-verified reservation hold or approval request — never marked confirmed until payment succeeds.
              </p>

              <button
                type="submit"
                disabled={!selectedSlot || submitting}
                className="mt-5 w-full rounded-full bg-[var(--btn-bg)] py-3.5 text-sm font-semibold text-[var(--btn-ink)] border-0 cursor-pointer hover:bg-[var(--accent)] disabled:opacity-50"
              >
                {!isAuthenticated
                  ? 'Sign In to Reserve Slot'
                  : submitting
                    ? 'Reserving...'
                    : selectedService?.bookingMode === 'instant'
                      ? 'Reserve Slot Hold'
                      : 'Submit Booking Request'}
              </button>
            </div>
          </aside>
        </form>
      </div>
    </div>
  );
}
