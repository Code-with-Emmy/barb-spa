'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import type {
  ProviderWorkspace,
} from '@/lib/repositories/provider-repository';
import type {
  AreaSummary,
  CategorySummary,
} from '@/lib/repositories/discovery-repository';
import type { ProviderCompleteness } from '@/lib/services/provider-service';
import { formatNairaFromKobo } from '@/lib/format/currency';

const DAY_LABELS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const STEPS = [
  { id: 1, label: 'Profile Basics' },
  { id: 2, label: 'Location & Areas' },
  { id: 3, label: 'Services & Pricing' },
  { id: 4, label: 'Availability' },
  { id: 5, label: 'Verification & Policy' },
  { id: 6, label: 'Preview & Submit' },
];

export function ProviderOnboardingWizard({
  initialWorkspace,
  initialCompleteness,
  categories,
  areas,
}: {
  initialWorkspace: ProviderWorkspace;
  initialCompleteness: ProviderCompleteness;
  categories: CategorySummary[];
  areas: AreaSummary[];
}) {
  const [workspace, setWorkspace] = useState<ProviderWorkspace>(initialWorkspace);
  const [completeness, setCompleteness] = useState<ProviderCompleteness>(initialCompleteness);
  const [step, setStep] = useState<number>(initialWorkspace.provider?.onboarding_step ?? 1);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Step 1: Basics
  const [providerType, setProviderType] = useState<'independent' | 'business'>(
    workspace.provider?.provider_type ?? 'independent',
  );
  const [displayName, setDisplayName] = useState(workspace.provider?.display_name ?? '');
  const [slug, setSlug] = useState(workspace.provider?.slug ?? '');
  const [bio, setBio] = useState(workspace.provider?.bio ?? '');
  const [atHomeEnabled, setAtHomeEnabled] = useState(workspace.provider?.at_home_enabled ?? false);
  const [instantBookEnabled, setInstantBookEnabled] = useState(
    workspace.provider?.instant_book_enabled ?? true,
  );

  // Step 2: Location & Area
  const [locName, setLocName] = useState('Main Studio');
  const [locAddress, setLocAddress] = useState('');
  const [locArea, setLocArea] = useState(areas[0]?.area ?? 'Lekki Phase 1');
  const [homeArea, setHomeArea] = useState(areas[0]?.area ?? 'Lekki Phase 1');
  const [travelFeeNgn, setTravelFeeNgn] = useState('3000');

  // Step 3: Service
  const [svcName, setSvcName] = useState('');
  const [svcCategoryId, setSvcCategoryId] = useState(categories[0]?.id ?? '');
  const [svcDuration, setSvcDuration] = useState('45');
  const [svcInStorePrice, setSvcInStorePrice] = useState('15000');
  const [svcIsAtHome, setSvcIsAtHome] = useState(false);
  const [svcAtHomePrice, setSvcAtHomePrice] = useState('25000');
  const [svcBookingMode, setSvcBookingMode] = useState<'instant' | 'approval'>('instant');

  // Step 4: Availability
  const [rules, setRules] = useState(() =>
    DAY_LABELS.map((_, idx) => {
      const existing = workspace.availabilityRules.find((r) => r.day_of_week === idx);
      return {
        dayOfWeek: idx,
        isAvailable: existing ? existing.is_available : idx >= 1 && idx <= 6,
        startTime: existing ? existing.start_time.slice(0, 5) : '09:00',
        endTime: existing ? existing.end_time.slice(0, 5) : '18:00',
      };
    }),
  );

  // Step 5: Verification & Policy
  const [cancellationPolicy, setCancellationPolicy] = useState<
    'flexible_24h' | 'moderate_48h' | 'strict_72h'
  >(workspace.provider?.cancellation_policy ?? 'flexible_24h');
  const [verificationType, setVerificationType] = useState<'identity' | 'business'>('identity');
  const [documentType, setDocumentType] = useState('NIN / National ID');
  const [documentPath, setDocumentPath] = useState('verifications/id-document.pdf');

  async function refreshWorkspace() {
    const res = await fetch('/api/provider/onboarding', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      setWorkspace(data.workspace);
      setCompleteness(data.completeness);
    }
  }

  async function handleSaveBasics(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);

    try {
      const computedSlug =
        slug.trim() ||
        displayName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '');

      const res = await fetch('/api/provider/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          providerId: workspace.provider?.id,
          providerType,
          displayName,
          slug: computedSlug,
          bio,
          atHomeEnabled,
          instantBookEnabled,
          cancellationPolicy,
          onboardingStep: Math.max(step, 2),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to save profile.');
      setSlug(json.provider.slug);
      await refreshWorkspace();
      setMessage('Profile basics saved.');
      setStep(2);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  }

  async function handleAddLocation(e: React.FormEvent) {
    e.preventDefault();
    if (!workspace.provider) {
      setError('Save profile basics first.');
      return;
    }
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch('/api/provider/locations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          providerId: workspace.provider.id,
          name: locName,
          addressLine: locAddress,
          area: locArea,
          city: 'Lagos',
          state: 'Lagos',
          isPrimary: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to save studio location.');
      await refreshWorkspace();
      setLocAddress('');
      setMessage('Studio location saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save location.');
    } finally {
      setSaving(false);
    }
  }

  async function handleAddServiceArea(e: React.FormEvent) {
    e.preventDefault();
    if (!workspace.provider) return;
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch('/api/provider/service-areas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          providerId: workspace.provider.id,
          city: 'Lagos',
          area: homeArea,
          travelFeeNgn: Number(travelFeeNgn) || 0,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to save home-service area.');
      await refreshWorkspace();
      setMessage('Home-service area added.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add service area.');
    } finally {
      setSaving(false);
    }
  }

  async function handleAddService(e: React.FormEvent) {
    e.preventDefault();
    if (!workspace.provider) return;
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch('/api/provider/services', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          providerId: workspace.provider.id,
          categoryId: svcCategoryId || null,
          name: svcName,
          durationMinutes: Number(svcDuration) || 45,
          isInStore: true,
          inStorePriceNgn: Number(svcInStorePrice) || 0,
          isAtHome: svcIsAtHome,
          atHomePriceNgn: svcIsAtHome ? Number(svcAtHomePrice) || 0 : null,
          bookingMode: svcBookingMode,
          isPublished: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to save service.');
      await refreshWorkspace();
      setSvcName('');
      setMessage('Service added to your menu.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save service.');
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveAvailability(e: React.FormEvent) {
    e.preventDefault();
    if (!workspace.provider) return;
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch('/api/provider/availability', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          providerId: workspace.provider.id,
          rules,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to save schedule.');
      await refreshWorkspace();
      setMessage('Weekly schedule saved.');
      setStep(5);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save schedule.');
    } finally {
      setSaving(false);
    }
  }

  async function handleSubmitVerification(e: React.FormEvent) {
    e.preventDefault();
    if (!workspace.provider) return;
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch('/api/provider/verifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          providerId: workspace.provider.id,
          verificationType,
          documentType,
          documentStoragePath: documentPath,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to record verification.');
      await refreshWorkspace();
      setMessage('Verification document recorded.');
      setStep(6);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save verification.');
    } finally {
      setSaving(false);
    }
  }

  async function handleFinalSubmit() {
    if (!workspace.provider) return;
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch('/api/provider/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ providerId: workspace.provider.id }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Unable to submit for review.');
      await refreshWorkspace();
      setMessage('Application submitted for admin review!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="discover-shell light min-h-screen bg-[var(--mainbg)] text-[var(--fonts-100)]">
      <div className="mx-auto max-w-5xl px-5 py-10 sm:px-8">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--lines)] pb-6">
          <div>
            <p className="text-xs uppercase tracking-[0.14em] text-[var(--fonts-64)]">
              Barb Spa Provider Onboarding
            </p>
            <h1 className="mt-1 text-3xl font-normal tracking-[-0.03em]">
              Set up your <span className="it">studio</span> or pro profile
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <span className="rounded-full bg-[var(--secondbg)] px-4 py-2 text-xs font-medium">
              {completeness.scorePercent}% complete
            </span>
            <Link
              href="/provider/dashboard"
              className="rounded-full border border-[var(--lines)] px-4 py-2 text-xs font-medium text-[var(--fonts-100)] no-underline hover:border-[var(--accent)]"
            >
              Go to Dashboard
            </Link>
          </div>
        </div>

        {/* Stepper */}
        <nav aria-label="Onboarding steps" className="mb-8 grid grid-cols-2 gap-2 sm:grid-cols-6">
          {STEPS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStep(s.id)}
              className={`rounded-xl border px-3 py-2.5 text-left text-xs font-medium cursor-pointer transition-colors ${
                step === s.id
                  ? 'border-transparent bg-[var(--btn-bg)] text-[var(--btn-ink)]'
                  : 'border-[var(--lines)] bg-[var(--secondbg)] text-[var(--fonts-64)] hover:text-[var(--fonts-100)]'
              }`}
            >
              <span className="block text-[10px] opacity-70">0{s.id}</span>
              <span>{s.label}</span>
            </button>
          ))}
        </nav>

        {!workspace.configured && (
          <div className="mb-6 rounded-2xl border border-[var(--lines)] bg-[var(--secondbg)] p-4 text-sm text-[var(--fonts-64)]">
            Supabase is not configured in this local environment. Connect Supabase and apply Phase 4 migrations to persist provider drafts.
          </div>
        )}

        {error && (
          <div role="alert" className="mb-6 rounded-2xl border border-red-400/50 bg-red-500/10 p-4 text-sm text-red-900">
            {error}
          </div>
        )}
        {message && (
          <div role="status" className="mb-6 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-emerald-950">
            {message}
          </div>
        )}

        {/* Step 1: Basics */}
        {step === 1 && (
          <form onSubmit={handleSaveBasics} className="space-y-5 rounded-[1.75rem] border border-[var(--lines)] bg-[var(--card-surface)] p-6 sm:p-8">
            <h2 className="text-xl font-medium">1. Account Type &amp; Profile Basics</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-xs font-medium">
                Account Type
                <select
                  value={providerType}
                  onChange={(e) => setProviderType(e.target.value as 'independent' | 'business')}
                  className="mt-1.5 w-full rounded-xl border border-[var(--lines)] bg-[var(--mainbg)] px-3.5 py-2.5 text-sm"
                >
                  <option value="independent">Independent Professional</option>
                  <option value="business">Registered Business / Salon / Spa</option>
                </select>
              </label>

              <label className="block text-xs font-medium">
                Display Name
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g. Lekki Sharp Studio"
                  className="mt-1.5 w-full rounded-xl border border-[var(--lines)] bg-[var(--mainbg)] px-3.5 py-2.5 text-sm"
                />
              </label>
            </div>

            <label className="block text-xs font-medium">
              Public Profile URL Slug
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="lekki-sharp-studio"
                className="mt-1.5 w-full rounded-xl border border-[var(--lines)] bg-[var(--mainbg)] px-3.5 py-2.5 text-sm"
              />
            </label>

            <label className="block text-xs font-medium">
              About Your Services
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Describe your specialties, experience, and atmosphere..."
                className="mt-1.5 w-full rounded-xl border border-[var(--lines)] bg-[var(--mainbg)] px-3.5 py-2.5 text-sm"
              />
            </label>

            <div className="flex flex-wrap gap-6 pt-2 text-sm">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={instantBookEnabled}
                  onChange={(e) => setInstantBookEnabled(e.target.checked)}
                />
                <span>Allow instant booking</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={atHomeEnabled}
                  onChange={(e) => setAtHomeEnabled(e.target.checked)}
                />
                <span>Offer at-home / mobile visits</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="rounded-full bg-[var(--btn-bg)] px-6 py-3 text-sm font-semibold text-[var(--btn-ink)] border-0 cursor-pointer hover:bg-[var(--accent)] disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save & Continue'}
            </button>
          </form>
        )}

        {/* Step 2: Location & Areas */}
        {step === 2 && (
          <div className="space-y-6 rounded-[1.75rem] border border-[var(--lines)] bg-[var(--card-surface)] p-6 sm:p-8">
            <h2 className="text-xl font-medium">2. Studio Location &amp; At-Home Coverage</h2>
            <form onSubmit={handleAddLocation} className="grid gap-4 sm:grid-cols-2">
              <label className="block text-xs font-medium">
                Location Name
                <input
                  type="text"
                  required
                  value={locName}
                  onChange={(e) => setLocName(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[var(--lines)] bg-[var(--mainbg)] px-3.5 py-2.5 text-sm"
                />
              </label>
              <label className="block text-xs font-medium">
                Lagos Area
                <select
                  value={locArea}
                  onChange={(e) => setLocArea(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[var(--lines)] bg-[var(--mainbg)] px-3.5 py-2.5 text-sm"
                >
                  {areas.map((a) => (
                    <option key={a.id} value={a.area}>
                      {a.area}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-xs font-medium sm:col-span-2">
                Street Address (kept private until booking confirmation)
                <input
                  type="text"
                  required
                  value={locAddress}
                  onChange={(e) => setLocAddress(e.target.value)}
                  placeholder="12 Admiralty Way, Lekki Phase 1"
                  className="mt-1.5 w-full rounded-xl border border-[var(--lines)] bg-[var(--mainbg)] px-3.5 py-2.5 text-sm"
                />
              </label>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-full bg-[var(--btn-bg)] px-5 py-2.5 text-xs font-semibold text-[var(--btn-ink)] border-0 cursor-pointer hover:bg-[var(--accent)]"
                >
                  Add Studio Location
                </button>
              </div>
            </form>

            <form onSubmit={handleAddServiceArea} className="grid gap-4 border-t border-[var(--lines)] pt-6 sm:grid-cols-2">
              <label className="block text-xs font-medium">
                Home-Service Area (optional)
                <select
                  value={homeArea}
                  onChange={(e) => setHomeArea(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[var(--lines)] bg-[var(--mainbg)] px-3.5 py-2.5 text-sm"
                >
                  {areas.map((a) => (
                    <option key={a.id} value={a.area}>
                      {a.area}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-xs font-medium">
                Travel Fee (NGN)
                <input
                  type="number"
                  min={0}
                  value={travelFeeNgn}
                  onChange={(e) => setTravelFeeNgn(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[var(--lines)] bg-[var(--mainbg)] px-3.5 py-2.5 text-sm"
                />
              </label>
              <div className="sm:col-span-2 flex justify-between">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-full border border-[var(--lines)] bg-[var(--secondbg)] px-5 py-2.5 text-xs font-medium cursor-pointer"
                >
                  Add Home Area
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="rounded-full bg-[var(--btn-bg)] px-6 py-2.5 text-xs font-semibold text-[var(--btn-ink)] border-0 cursor-pointer"
                >
                  Continue to Services →
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Step 3: Services */}
        {step === 3 && (
          <div className="space-y-6 rounded-[1.75rem] border border-[var(--lines)] bg-[var(--card-surface)] p-6 sm:p-8">
            <h2 className="text-xl font-medium">3. Services &amp; NGN Pricing</h2>
            <form onSubmit={handleAddService} className="grid gap-4 sm:grid-cols-2">
              <label className="block text-xs font-medium">
                Service Name
                <input
                  type="text"
                  required
                  value={svcName}
                  onChange={(e) => setSvcName(e.target.value)}
                  placeholder="e.g. Executive Fade & Beard Trim"
                  className="mt-1.5 w-full rounded-xl border border-[var(--lines)] bg-[var(--mainbg)] px-3.5 py-2.5 text-sm"
                />
              </label>
              <label className="block text-xs font-medium">
                Category
                <select
                  value={svcCategoryId}
                  onChange={(e) => setSvcCategoryId(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[var(--lines)] bg-[var(--mainbg)] px-3.5 py-2.5 text-sm"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-xs font-medium">
                Duration (minutes)
                <input
                  type="number"
                  min={10}
                  max={480}
                  value={svcDuration}
                  onChange={(e) => setSvcDuration(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[var(--lines)] bg-[var(--mainbg)] px-3.5 py-2.5 text-sm"
                />
              </label>
              <label className="block text-xs font-medium">
                In-Store Price (NGN)
                <input
                  type="number"
                  min={500}
                  value={svcInStorePrice}
                  onChange={(e) => setSvcInStorePrice(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[var(--lines)] bg-[var(--mainbg)] px-3.5 py-2.5 text-sm"
                />
              </label>
              <label className="flex items-center gap-2 text-sm sm:col-span-2">
                <input
                  type="checkbox"
                  checked={svcIsAtHome}
                  onChange={(e) => setSvcIsAtHome(e.target.checked)}
                />
                <span>Also offer this service at the customer&apos;s home</span>
              </label>
              {svcIsAtHome && (
                <label className="block text-xs font-medium">
                  At-Home Price (NGN)
                  <input
                    type="number"
                    min={500}
                    value={svcAtHomePrice}
                    onChange={(e) => setSvcAtHomePrice(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[var(--lines)] bg-[var(--mainbg)] px-3.5 py-2.5 text-sm"
                  />
                </label>
              )}
              <label className="block text-xs font-medium">
                Booking Flow
                <select
                  value={svcBookingMode}
                  onChange={(e) => setSvcBookingMode(e.target.value as 'instant' | 'approval')}
                  className="mt-1.5 w-full rounded-xl border border-[var(--lines)] bg-[var(--mainbg)] px-3.5 py-2.5 text-sm"
                >
                  <option value="instant">Instant Booking</option>
                  <option value="approval">Requires Provider Approval</option>
                </select>
              </label>
              <div className="sm:col-span-2 flex justify-between">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-full border border-[var(--lines)] bg-[var(--secondbg)] px-5 py-2.5 text-xs font-medium cursor-pointer"
                >
                  Add Service
                </button>
                <button
                  type="button"
                  onClick={() => setStep(4)}
                  className="rounded-full bg-[var(--btn-bg)] px-6 py-2.5 text-xs font-semibold text-[var(--btn-ink)] border-0 cursor-pointer"
                >
                  Continue to Availability →
                </button>
              </div>
            </form>

            {workspace.services.length > 0 && (
              <div className="border-t border-[var(--lines)] pt-4">
                <p className="mb-2 text-xs font-medium text-[var(--fonts-64)]">
                  Saved services ({workspace.services.length})
                </p>
                <ul className="space-y-2 text-sm">
                  {workspace.services.map((s) => (
                    <li
                      key={s.id}
                      className="flex items-center justify-between rounded-xl bg-[var(--secondbg)] px-4 py-2.5"
                    >
                      <span>{s.name}</span>
                      <span className="text-xs text-[var(--fonts-64)]">
                        {formatNairaFromKobo(s.in_store_price_kobo)} · {s.duration_minutes ?? s.duration}m
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Step 4: Availability */}
        {step === 4 && (
          <form onSubmit={handleSaveAvailability} className="space-y-4 rounded-[1.75rem] border border-[var(--lines)] bg-[var(--card-surface)] p-6 sm:p-8">
            <h2 className="text-xl font-medium">4. Weekly Availability</h2>
            <div className="space-y-2.5">
              {rules.map((rule, idx) => (
                <div
                  key={rule.dayOfWeek}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--lines)] bg-[var(--mainbg)] px-4 py-2.5 text-sm"
                >
                  <label className="flex items-center gap-2.5 font-medium w-32">
                    <input
                      type="checkbox"
                      checked={rule.isAvailable}
                      onChange={(e) => {
                        const next = [...rules];
                        next[idx] = { ...rule, isAvailable: e.target.checked };
                        setRules(next);
                      }}
                    />
                    <span>{DAY_LABELS[rule.dayOfWeek]}</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="time"
                      disabled={!rule.isAvailable}
                      value={rule.startTime}
                      onChange={(e) => {
                        const next = [...rules];
                        next[idx] = { ...rule, startTime: e.target.value };
                        setRules(next);
                      }}
                      className="rounded-lg border border-[var(--lines)] px-2.5 py-1 text-xs"
                    />
                    <span className="text-xs text-[var(--fonts-64)]">to</span>
                    <input
                      type="time"
                      disabled={!rule.isAvailable}
                      value={rule.endTime}
                      onChange={(e) => {
                        const next = [...rules];
                        next[idx] = { ...rule, endTime: e.target.value };
                        setRules(next);
                      }}
                      className="rounded-lg border border-[var(--lines)] px-2.5 py-1 text-xs"
                    />
                  </div>
                </div>
              ))}
            </div>
            <button
              type="submit"
              disabled={saving}
              className="rounded-full bg-[var(--btn-bg)] px-6 py-3 text-sm font-semibold text-[var(--btn-ink)] border-0 cursor-pointer hover:bg-[var(--accent)]"
            >
              {saving ? 'Saving...' : 'Save Weekly Hours & Continue'}
            </button>
          </form>
        )}

        {/* Step 5: Verification & Policy */}
        {step === 5 && (
          <form onSubmit={handleSubmitVerification} className="space-y-5 rounded-[1.75rem] border border-[var(--lines)] bg-[var(--card-surface)] p-6 sm:p-8">
            <h2 className="text-xl font-medium">5. Verification &amp; Cancellation Policy</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-xs font-medium">
                Cancellation Policy
                <select
                  value={cancellationPolicy}
                  onChange={(e) =>
                    setCancellationPolicy(
                      e.target.value as 'flexible_24h' | 'moderate_48h' | 'strict_72h',
                    )
                  }
                  className="mt-1.5 w-full rounded-xl border border-[var(--lines)] bg-[var(--mainbg)] px-3.5 py-2.5 text-sm"
                >
                  <option value="flexible_24h">Flexible (24h notice)</option>
                  <option value="moderate_48h">Moderate (48h notice)</option>
                  <option value="strict_72h">Strict (72h notice)</option>
                </select>
              </label>
              <label className="block text-xs font-medium">
                Verification Type
                <select
                  value={verificationType}
                  onChange={(e) =>
                    setVerificationType(e.target.value as 'identity' | 'business')
                  }
                  className="mt-1.5 w-full rounded-xl border border-[var(--lines)] bg-[var(--mainbg)] px-3.5 py-2.5 text-sm"
                >
                  <option value="identity">Government ID (NIN / Passport / Driver&apos;s Licence)</option>
                  <option value="business">Business Registration (CAC Certificate)</option>
                </select>
              </label>
              <label className="block text-xs font-medium">
                Document Name
                <input
                  type="text"
                  required
                  value={documentType}
                  onChange={(e) => setDocumentType(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[var(--lines)] bg-[var(--mainbg)] px-3.5 py-2.5 text-sm"
                />
              </label>
              <label className="block text-xs font-medium">
                Private Storage Reference
                <input
                  type="text"
                  required
                  value={documentPath}
                  onChange={(e) => setDocumentPath(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[var(--lines)] bg-[var(--mainbg)] px-3.5 py-2.5 text-sm"
                />
              </label>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="rounded-full bg-[var(--btn-bg)] px-6 py-3 text-sm font-semibold text-[var(--btn-ink)] border-0 cursor-pointer hover:bg-[var(--accent)]"
            >
              {saving ? 'Saving...' : 'Save Verification & Review'}
            </button>
          </form>
        )}

        {/* Step 6: Review & Submit */}
        {step === 6 && (
          <div className="space-y-6 rounded-[1.75rem] border border-[var(--lines)] bg-[var(--card-surface)] p-6 sm:p-8">
            <h2 className="text-xl font-medium">6. Readiness Check &amp; Submit</h2>
            <p className="text-sm text-[var(--fonts-64)]">
              Current status:{' '}
              <strong className="text-[var(--fonts-100)]">
                {workspace.provider?.status ?? 'draft'}
              </strong>
              . Providers cannot publish or accept bookings until approved by an administrator.
            </p>

            {completeness.missingItems.length > 0 ? (
              <div className="rounded-2xl border border-amber-400/50 bg-amber-500/10 p-4 text-sm">
                <p className="font-medium">Still needed before submission:</p>
                <ul className="mt-2 list-disc pl-5 space-y-1">
                  {completeness.missingItems.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ) : (
              <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm">
                All required onboarding checks are complete.
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={saving || !completeness.readyToSubmit}
                onClick={handleFinalSubmit}
                className="rounded-full bg-[var(--btn-bg)] px-6 py-3 text-sm font-semibold text-[var(--btn-ink)] border-0 cursor-pointer hover:bg-[var(--accent)] disabled:opacity-50"
              >
                {saving ? 'Submitting...' : 'Submit for Admin Approval'}
              </button>
              <Link
                href="/provider/dashboard/preview"
                className="rounded-full border border-[var(--lines)] px-6 py-3 text-sm font-medium text-[var(--fonts-100)] no-underline hover:border-[var(--accent)]"
              >
                Preview Customer Profile
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
