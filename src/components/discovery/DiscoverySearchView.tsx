'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type {
  AreaSummary,
  CategorySummary,
  DiscoverySearchResult,
} from '@/lib/repositories/discovery-repository';
import type { DiscoveryQueryInput } from '@/lib/validation/discovery';
import { ProviderCard } from './ProviderCard';
import { DiscoverSvgSprite } from '@/components/discover/DiscoverIcons';

export function DiscoverySearchView({
  categories,
  areas,
  results,
  filters,
}: {
  categories: CategorySummary[];
  areas: AreaSummary[];
  results: DiscoverySearchResult;
  filters: DiscoveryQueryInput;
}) {
  const router = useRouter();
  const [q, setQ] = useState(filters.q ?? '');
  const [category, setCategory] = useState(filters.category ?? '');
  const [area, setArea] = useState(filters.area ?? '');
  const [mode, setMode] = useState(filters.mode);
  const [providerType, setProviderType] = useState(filters.providerType);
  const [bookingMode, setBookingMode] = useState(filters.bookingMode);
  const [sort, setSort] = useState(filters.sort);

  const applyFilters = (overrides?: Partial<DiscoveryQueryInput>) => {
    const next = {
      q,
      category,
      area,
      mode,
      providerType,
      bookingMode,
      sort,
      ...overrides,
    };
    const params = new URLSearchParams();
    if (next.q) params.set('q', next.q);
    if (next.category) params.set('category', next.category);
    if (next.area) params.set('area', next.area);
    if (next.mode && next.mode !== 'all') params.set('mode', next.mode);
    if (next.providerType && next.providerType !== 'all') {
      params.set('providerType', next.providerType);
    }
    if (next.bookingMode && next.bookingMode !== 'all') {
      params.set('bookingMode', next.bookingMode);
    }
    if (next.sort && next.sort !== 'recommended') params.set('sort', next.sort);

    const qs = params.toString();
    router.push(qs ? `/discover?${qs}` : '/discover');
  };

  const resetFilters = () => {
    setQ('');
    setCategory('');
    setArea('');
    setMode('all');
    setProviderType('all');
    setBookingMode('all');
    setSort('recommended');
    router.push('/discover');
  };

  return (
    <div className="discover-shell light min-h-screen flex flex-col">
      <DiscoverSvgSprite />

      <header className="border-b border-[var(--lines)] px-4 py-4 sm:px-8">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 text-[var(--fonts-100)] no-underline"
          >
            <svg className="h-8 w-8">
              <use href="#discover-logo" />
            </svg>
            <span className="text-lg font-medium tracking-[-0.03em]">
              Barb Spa
            </span>
          </Link>

          <nav className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/auth/signup"
              className="rounded-full border border-[var(--fonts-20)] px-3.5 py-2 text-xs font-medium text-[var(--fonts-100)] no-underline hover:border-[var(--accent)]"
            >
              Join as Provider
            </Link>
            <Link
              href="/auth/login"
              className="rounded-full bg-[var(--btn-bg)] px-4 py-2 text-xs font-semibold text-[var(--btn-ink)] no-underline hover:bg-[var(--accent)]"
            >
              Sign In
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-8 sm:py-12">
        {/* Title & Search Bar */}
        <div className="mb-8">
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-[var(--fonts-64)]">
            Lagos Beauty &amp; Personal-Care Marketplace
          </p>
          <h1 className="mt-2 text-3xl sm:text-5xl font-normal tracking-[-0.03em] text-[var(--fonts-100)]">
            Find your next <span className="it text-[1.08em]">appointment.</span>
          </h1>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              applyFilters();
            }}
            className="mt-6 grid grid-cols-1 sm:grid-cols-12 gap-3 rounded-[1.75rem] border border-[var(--lines)] bg-[var(--secondbg)] p-3"
          >
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search barber, braids, facial, massage, or studio..."
              aria-label="Search services or providers"
              className="sm:col-span-5 rounded-xl border border-[var(--lines)] bg-[var(--card-surface)] px-4 py-3 text-sm text-[var(--fonts-100)] placeholder:text-[var(--fonts-50)] focus:border-[var(--accent)] focus:outline-none"
            />

            <select
              value={area}
              onChange={(e) => {
                setArea(e.target.value);
                applyFilters({ area: e.target.value });
              }}
              aria-label="Filter by Lagos area"
              className="sm:col-span-3 rounded-xl border border-[var(--lines)] bg-[var(--card-surface)] px-3.5 py-3 text-sm text-[var(--fonts-100)] focus:border-[var(--accent)] focus:outline-none"
            >
              <option value="">All Lagos Areas</option>
              {areas.map((a) => (
                <option key={a.id} value={a.area}>
                  {a.area}
                </option>
              ))}
            </select>

            <select
              value={mode}
              onChange={(e) => {
                const val = e.target.value as 'all' | 'in_store' | 'at_home';
                setMode(val);
                applyFilters({ mode: val });
              }}
              aria-label="Filter by service location mode"
              className="sm:col-span-2 rounded-xl border border-[var(--lines)] bg-[var(--card-surface)] px-3.5 py-3 text-sm text-[var(--fonts-100)] focus:border-[var(--accent)] focus:outline-none"
            >
              <option value="all">In-store &amp; Home</option>
              <option value="in_store">In-store only</option>
              <option value="at_home">At-home service</option>
            </select>

            <button
              type="submit"
              className="sm:col-span-2 rounded-xl bg-[var(--btn-bg)] px-5 py-3 text-sm font-semibold text-[var(--btn-ink)] border-0 cursor-pointer hover:bg-[var(--accent)]"
            >
              Search
            </button>
          </form>
        </div>

        {/* Category Pills */}
        <div className="mb-6 flex items-center gap-2 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <button
            type="button"
            onClick={() => {
              setCategory('');
              applyFilters({ category: '' });
            }}
            className={`shrink-0 rounded-full px-4 py-2 text-xs font-medium border cursor-pointer transition-colors ${
              category === ''
                ? 'border-transparent bg-[var(--btn-bg)] text-[var(--btn-ink)]'
                : 'border-[var(--lines)] bg-[var(--secondbg)] text-[var(--fonts-100)]'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setCategory(cat.slug);
                applyFilters({ category: cat.slug });
              }}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-medium border cursor-pointer transition-colors ${
                category === cat.slug
                  ? 'border-transparent bg-[var(--btn-bg)] text-[var(--btn-ink)]'
                  : 'border-[var(--lines)] bg-[var(--secondbg)] text-[var(--fonts-100)]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Secondary Filters & Sort Bar */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--lines)] pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={providerType}
              onChange={(e) => {
                const val = e.target.value as 'all' | 'independent' | 'business';
                setProviderType(val);
                applyFilters({ providerType: val });
              }}
              aria-label="Filter by provider type"
              className="rounded-full border border-[var(--lines)] bg-[var(--secondbg)] px-3.5 py-1.5 text-xs text-[var(--fonts-100)]"
            >
              <option value="all">Businesses &amp; Independents</option>
              <option value="business">Businesses &amp; Salons</option>
              <option value="independent">Independent Pros</option>
            </select>

            <select
              value={bookingMode}
              onChange={(e) => {
                const val = e.target.value as 'all' | 'instant' | 'approval';
                setBookingMode(val);
                applyFilters({ bookingMode: val });
              }}
              aria-label="Filter by booking mode"
              className="rounded-full border border-[var(--lines)] bg-[var(--secondbg)] px-3.5 py-1.5 text-xs text-[var(--fonts-100)]"
            >
              <option value="all">Instant &amp; Request</option>
              <option value="instant">Instant Booking</option>
              <option value="approval">Provider Approval</option>
            </select>

            {(q ||
              category ||
              area ||
              mode !== 'all' ||
              providerType !== 'all' ||
              bookingMode !== 'all') && (
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-full px-3 py-1.5 text-xs font-medium text-[var(--fonts-64)] underline underline-offset-4 bg-transparent border-0 cursor-pointer hover:text-[var(--fonts-100)]"
              >
                Clear filters
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-[var(--fonts-64)]">
              {results.total} {results.total === 1 ? 'provider' : 'providers'}
            </span>
            <select
              value={sort}
              onChange={(e) => {
                const val = e.target.value as DiscoveryQueryInput['sort'];
                setSort(val);
                applyFilters({ sort: val });
              }}
              aria-label="Sort providers"
              className="rounded-full border border-[var(--lines)] bg-[var(--secondbg)] px-3.5 py-1.5 text-xs text-[var(--fonts-100)]"
            >
              <option value="recommended">Recommended</option>
              <option value="rating">Top Rated</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Results Grid or Honest Empty State */}
        {results.items.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {results.items.map((provider) => (
              <ProviderCard key={provider.id} provider={provider} />
            ))}
          </div>
        ) : (
          <div className="rounded-[2rem] border border-[var(--lines)] bg-[var(--secondbg)] p-8 sm:p-12 text-center">
            <h2 className="text-2xl font-normal text-[var(--fonts-100)]">
              {results.configured
                ? 'No published providers match these filters yet'
                : 'Discovery is ready for live supply'}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-[var(--fonts-64)]">
              {results.configured
                ? 'Try clearing filters or browsing another Lagos area. Real verified barbers, salons, and spas appear here once approved.'
                : 'Connect Supabase and apply Phase 3 migrations to load approved Lagos barbershops, salons, spas, and independent professionals.'}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-full border border-[var(--lines)] bg-[var(--card-surface)] px-5 py-2.5 text-xs font-medium text-[var(--fonts-100)] cursor-pointer hover:border-[var(--accent)]"
              >
                Reset filters
              </button>
              <Link
                href="/auth/signup"
                className="rounded-full bg-[var(--btn-bg)] px-5 py-2.5 text-xs font-semibold text-[var(--btn-ink)] no-underline hover:bg-[var(--accent)]"
              >
                Register as a Provider →
              </Link>
            </div>
          </div>
        )}
      </main>

      <footer className="border-t border-[var(--lines)] px-4 py-6 text-center text-xs text-[var(--fonts-64)]">
        Barb Spa · Lagos Beauty &amp; Personal-Care Marketplace · NGN (₦)
      </footer>
    </div>
  );
}
