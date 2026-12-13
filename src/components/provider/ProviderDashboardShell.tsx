'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import type { ProviderWorkspace } from '@/lib/repositories/provider-repository';
import type { ProviderCompleteness } from '@/lib/services/provider-service';
import { formatNairaFromKobo } from '@/lib/format/currency';

type TabId = 'overview' | 'services' | 'availability' | 'locations' | 'portfolio' | 'team';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function ProviderDashboardShell({
  initialWorkspace,
  completeness,
  userEmail,
}: {
  initialWorkspace: ProviderWorkspace;
  completeness: ProviderCompleteness;
  userEmail: string;
}) {
  const [workspace, setWorkspace] = useState<ProviderWorkspace>(initialWorkspace);
  const [tab, setTab] = useState<TabId>('overview');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [portfolioCaption, setPortfolioCaption] = useState('');
  const [exceptionDate, setExceptionDate] = useState('');
  const [exceptionReason, setExceptionReason] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const provider = workspace.provider;

  async function refresh() {
    const res = await fetch('/api/provider/onboarding', { cache: 'no-store' });
    if (res.ok) {
      const json = await res.json();
      setWorkspace(json.workspace);
    }
  }

  async function handleDeleteService(serviceId: string) {
    if (!provider) return;
    setErrorMsg(null);
    setStatusMsg(null);
    const res = await fetch(
      `/api/provider/services/${serviceId}?providerId=${provider.id}`,
      { method: 'DELETE' },
    );
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      setErrorMsg(json.error || 'Unable to delete service.');
      return;
    }
    await refresh();
    setStatusMsg('Service removed.');
  }

  async function handleAddPortfolio(e: React.FormEvent) {
    e.preventDefault();
    if (!provider) return;
    setErrorMsg(null);
    setStatusMsg(null);
    const res = await fetch('/api/provider/portfolio', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        providerId: provider.id,
        publicUrl: portfolioUrl,
        caption: portfolioCaption || null,
        isCover: workspace.portfolio.length === 0,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setErrorMsg(json.error || 'Unable to add portfolio photo.');
      return;
    }
    setPortfolioUrl('');
    setPortfolioCaption('');
    await refresh();
    setStatusMsg('Portfolio image submitted for moderation.');
  }

  async function handleAddException(e: React.FormEvent) {
    e.preventDefault();
    if (!provider) return;
    setErrorMsg(null);
    setStatusMsg(null);
    const res = await fetch('/api/provider/availability/exceptions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        providerId: provider.id,
        exceptionDate,
        isClosed: true,
        reason: exceptionReason || 'Closed',
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setErrorMsg(json.error || 'Unable to add time-off exception.');
      return;
    }
    setExceptionDate('');
    setExceptionReason('');
    await refresh();
    setStatusMsg('Date block saved.');
  }

  return (
    <div className="discover-shell light min-h-screen bg-[var(--mainbg)] text-[var(--fonts-100)]">
      <header className="border-b border-[var(--lines)] bg-[var(--card-surface)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <div>
            <p className="text-xs uppercase tracking-[0.14em] text-[var(--fonts-64)]">
              Provider Workspace · {userEmail}
            </p>
            <h1 className="mt-1 text-2xl font-medium tracking-[-0.02em]">
              {provider ? provider.display_name : 'No studio profile yet'}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {provider && (
              <span className="rounded-full bg-[var(--secondbg)] px-3.5 py-1.5 text-xs font-medium capitalize">
                Status: {provider.status.replace('_', ' ')}
              </span>
            )}
            <Link
              href="/provider/onboarding"
              className="rounded-full border border-[var(--lines)] px-4 py-2 text-xs font-medium text-[var(--fonts-100)] no-underline hover:border-[var(--accent)]"
            >
              Onboarding Wizard
            </Link>
            {provider && (
              <>
                <Link
                  href="/provider/dashboard/earnings"
                  className="rounded-full border border-[var(--lines)] px-4 py-2 text-xs font-medium text-[var(--fonts-100)] no-underline hover:border-[var(--accent)]"
                >
                  NGN Earnings &amp; Ledger
                </Link>
                <Link
                  href="/provider/dashboard/preview"
                  className="rounded-full bg-[var(--btn-bg)] px-4 py-2 text-xs font-semibold text-[var(--btn-ink)] no-underline hover:bg-[var(--accent)]"
                >
                  Preview Public Profile
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mx-auto flex max-w-6xl gap-2 overflow-x-auto px-5 pb-3 sm:px-8">
          {(
            [
              ['overview', 'Overview'],
              ['services', `Services (${workspace.services.length})`],
              ['availability', 'Availability'],
              ['locations', 'Locations & Areas'],
              ['portfolio', 'Portfolio & Verification'],
              ['team', `Team (${workspace.members.length})`],
            ] as [TabId, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-medium border cursor-pointer transition-colors ${
                tab === id
                  ? 'border-transparent bg-[var(--btn-bg)] text-[var(--btn-ink)]'
                  : 'border-[var(--lines)] bg-[var(--secondbg)] text-[var(--fonts-64)] hover:text-[var(--fonts-100)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
        {errorMsg && (
          <div role="alert" className="mb-6 rounded-2xl border border-red-400/50 bg-red-500/10 p-4 text-sm text-red-900">
            {errorMsg}
          </div>
        )}
        {statusMsg && (
          <div role="status" className="mb-6 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-emerald-950">
            {statusMsg}
          </div>
        )}

        {!provider ? (
          <div className="rounded-[2rem] border border-[var(--lines)] bg-[var(--secondbg)] p-8 text-center">
            <h2 className="text-2xl font-normal">Start your Barb Spa provider profile</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-[var(--fonts-64)]">
              Complete the 6-step onboarding wizard to add your services, NGN pricing, availability, and verification documents.
            </p>
            <Link
              href="/provider/onboarding"
              className="mt-6 inline-flex rounded-full bg-[var(--btn-bg)] px-6 py-3 text-sm font-semibold text-[var(--btn-ink)] no-underline hover:bg-[var(--accent)]"
            >
              Launch Onboarding Wizard →
            </Link>
          </div>
        ) : (
          <>
            {tab === 'overview' && (
              <div className="grid gap-6 md:grid-cols-3">
                <div className="rounded-[1.5rem] border border-[var(--lines)] bg-[var(--card-surface)] p-6">
                  <p className="text-xs uppercase tracking-[0.12em] text-[var(--fonts-64)]">
                    Profile Completeness
                  </p>
                  <p className="mt-2 text-3xl font-medium">
                    {completeness.scorePercent}%
                  </p>
                  <p className="mt-2 text-xs text-[var(--fonts-64)]">
                    {completeness.readyToSubmit
                      ? 'Ready for admin review.'
                      : `${completeness.missingItems.length} item(s) remaining.`}
                  </p>
                </div>

                <div className="rounded-[1.5rem] border border-[var(--lines)] bg-[var(--card-surface)] p-6">
                  <p className="text-xs uppercase tracking-[0.12em] text-[var(--fonts-64)]">
                    Upcoming Bookings
                  </p>
                  <p className="mt-2 text-3xl font-medium">0</p>
                  <p className="mt-2 text-xs text-[var(--fonts-64)]">
                    Live booking requests &amp; calendar holds activate in Phase 5.
                  </p>
                </div>

                <div className="rounded-[1.5rem] border border-[var(--lines)] bg-[var(--card-surface)] p-6">
                  <p className="text-xs uppercase tracking-[0.12em] text-[var(--fonts-64)]">
                    NGN Earnings &amp; Payouts
                  </p>
                  <p className="mt-2 text-3xl font-medium">₦0</p>
                  <p className="mt-2 text-xs text-[var(--fonts-64)]">
                    Verified Paystack deposits &amp; payouts activate in Phase 6.
                  </p>
                </div>
              </div>
            )}

            {tab === 'services' && (
              <div className="space-y-4 rounded-[1.5rem] border border-[var(--lines)] bg-[var(--card-surface)] p-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-medium">Service Menu</h2>
                  <Link
                    href="/provider/onboarding"
                    className="rounded-full bg-[var(--btn-bg)] px-4 py-2 text-xs font-semibold text-[var(--btn-ink)] no-underline"
                  >
                    + Add Service
                  </Link>
                </div>
                {workspace.services.length === 0 ? (
                  <p className="text-sm text-[var(--fonts-64)]">No services added yet.</p>
                ) : (
                  <ul className="divide-y divide-[var(--lines)]">
                    {workspace.services.map((svc) => (
                      <li key={svc.id} className="flex flex-wrap items-center justify-between gap-4 py-3.5">
                        <div>
                          <p className="font-medium">{svc.name}</p>
                          <p className="text-xs text-[var(--fonts-64)]">
                            {svc.duration_minutes ?? svc.duration}m · {svc.booking_mode} ·{' '}
                            {svc.is_in_store ? `In-store ${formatNairaFromKobo(svc.in_store_price_kobo)}` : ''}
                            {svc.is_at_home ? ` · At-home ${formatNairaFromKobo(svc.at_home_price_kobo)}` : ''}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteService(svc.id)}
                          className="rounded-full border border-[var(--lines)] px-3.5 py-1.5 text-xs text-red-700 cursor-pointer hover:bg-red-500/10"
                        >
                          Remove
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {tab === 'availability' && (
              <div className="grid gap-6 md:grid-cols-2">
                <div className="rounded-[1.5rem] border border-[var(--lines)] bg-[var(--card-surface)] p-6">
                  <h2 className="text-lg font-medium">Weekly Hours</h2>
                  <ul className="mt-4 space-y-2 text-sm">
                    {workspace.availabilityRules.map((rule) => (
                      <li key={rule.id} className="flex justify-between rounded-xl bg-[var(--secondbg)] px-4 py-2">
                        <span>{DAY_NAMES[rule.day_of_week]}</span>
                        <span className="text-[var(--fonts-64)]">
                          {rule.is_available
                            ? `${rule.start_time.slice(0, 5)} – ${rule.end_time.slice(0, 5)}`
                            : 'Closed'}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <form onSubmit={handleAddException} className="space-y-4 rounded-[1.5rem] border border-[var(--lines)] bg-[var(--card-surface)] p-6">
                  <h2 className="text-lg font-medium">Block a Date / Time Off</h2>
                  <label className="block text-xs font-medium">
                    Date
                    <input
                      type="date"
                      required
                      value={exceptionDate}
                      onChange={(e) => setExceptionDate(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[var(--lines)] bg-[var(--mainbg)] px-3.5 py-2.5 text-sm"
                    />
                  </label>
                  <label className="block text-xs font-medium">
                    Reason
                    <input
                      type="text"
                      value={exceptionReason}
                      onChange={(e) => setExceptionReason(e.target.value)}
                      placeholder="Public holiday / Personal day"
                      className="mt-1.5 w-full rounded-xl border border-[var(--lines)] bg-[var(--mainbg)] px-3.5 py-2.5 text-sm"
                    />
                  </label>
                  <button
                    type="submit"
                    className="rounded-full bg-[var(--btn-bg)] px-5 py-2.5 text-xs font-semibold text-[var(--btn-ink)] border-0 cursor-pointer"
                  >
                    Block Date
                  </button>
                  {workspace.availabilityExceptions.length > 0 && (
                    <ul className="space-y-1.5 border-t border-[var(--lines)] pt-3 text-xs text-[var(--fonts-64)]">
                      {workspace.availabilityExceptions.map((ex) => (
                        <li key={ex.id}>
                          {ex.exception_date} — {ex.reason ?? 'Closed'}
                        </li>
                      ))}
                    </ul>
                  )}
                </form>
              </div>
            )}

            {tab === 'locations' && (
              <div className="grid gap-6 md:grid-cols-2">
                <div className="rounded-[1.5rem] border border-[var(--lines)] bg-[var(--card-surface)] p-6">
                  <h2 className="text-lg font-medium">Studio Locations</h2>
                  <ul className="mt-4 space-y-2.5 text-sm">
                    {workspace.locations.map((loc) => (
                      <li key={loc.id} className="rounded-xl bg-[var(--secondbg)] p-3.5">
                        <p className="font-medium">{loc.name}</p>
                        <p className="text-xs text-[var(--fonts-64)]">
                          {loc.address_line} · {loc.area}, {loc.city}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-[1.5rem] border border-[var(--lines)] bg-[var(--card-surface)] p-6">
                  <h2 className="text-lg font-medium">At-Home Service Areas</h2>
                  <ul className="mt-4 space-y-2.5 text-sm">
                    {workspace.serviceAreas.map((area) => (
                      <li key={area.id} className="flex justify-between rounded-xl bg-[var(--secondbg)] p-3.5">
                        <span>{area.area}, {area.city}</span>
                        <span className="text-xs text-[var(--fonts-64)]">
                          Travel {formatNairaFromKobo(area.travel_fee_kobo)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {tab === 'portfolio' && (
              <div className="grid gap-6 md:grid-cols-2">
                <form onSubmit={handleAddPortfolio} className="space-y-4 rounded-[1.5rem] border border-[var(--lines)] bg-[var(--card-surface)] p-6">
                  <h2 className="text-lg font-medium">Add Portfolio Photo</h2>
                  <label className="block text-xs font-medium">
                    Approved HTTPS Image URL
                    <input
                      type="url"
                      required
                      value={portfolioUrl}
                      onChange={(e) => setPortfolioUrl(e.target.value)}
                      placeholder="https://images.unsplash.com/..."
                      className="mt-1.5 w-full rounded-xl border border-[var(--lines)] bg-[var(--mainbg)] px-3.5 py-2.5 text-sm"
                    />
                  </label>
                  <label className="block text-xs font-medium">
                    Caption
                    <input
                      type="text"
                      value={portfolioCaption}
                      onChange={(e) => setPortfolioCaption(e.target.value)}
                      placeholder="Skin fade & beard sculpting"
                      className="mt-1.5 w-full rounded-xl border border-[var(--lines)] bg-[var(--mainbg)] px-3.5 py-2.5 text-sm"
                    />
                  </label>
                  <button
                    type="submit"
                    className="rounded-full bg-[var(--btn-bg)] px-5 py-2.5 text-xs font-semibold text-[var(--btn-ink)] border-0 cursor-pointer"
                  >
                    Submit Photo for Moderation
                  </button>
                </form>

                <div className="rounded-[1.5rem] border border-[var(--lines)] bg-[var(--card-surface)] p-6">
                  <h2 className="text-lg font-medium">Verification Records</h2>
                  <ul className="mt-4 space-y-2 text-sm">
                    {workspace.verifications.map((v) => (
                      <li key={v.id} className="flex justify-between rounded-xl bg-[var(--secondbg)] p-3">
                        <span>{v.document_type ?? v.verification_type}</span>
                        <span className="text-xs uppercase">{v.status}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {tab === 'team' && (
              <div className="rounded-[1.5rem] border border-[var(--lines)] bg-[var(--card-surface)] p-6">
                <h2 className="text-lg font-medium">Team &amp; Staff Members</h2>
                <ul className="mt-4 space-y-2.5 text-sm">
                  {workspace.members.map((m) => (
                    <li key={m.id} className="flex justify-between rounded-xl bg-[var(--secondbg)] p-3.5">
                      <div>
                        <p className="font-medium">{m.fullName ?? m.email ?? 'Team Member'}</p>
                        <p className="text-xs text-[var(--fonts-64)]">{m.displayTitle ?? m.role}</p>
                      </div>
                      <span className="text-xs uppercase text-[var(--fonts-64)]">{m.role}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
