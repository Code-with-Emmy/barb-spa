import Image from 'next/image';
import Link from 'next/link';
import type { DiscoveryProviderProfile } from '@/lib/repositories/discovery-repository';
import { formatNairaFromKobo } from '@/lib/format/currency';
import { DiscoverSvgSprite } from '@/components/discover/DiscoverIcons';

export function ProviderProfileView({
  provider,
}: {
  provider: DiscoveryProviderProfile;
}) {
  const primaryLocation =
    provider.locations.find((l) => l.isPrimary) ?? provider.locations[0];

  return (
    <div className="discover-shell light min-h-screen flex flex-col">
      <DiscoverSvgSprite />

      <header className="border-b border-[var(--lines)] px-4 py-4 sm:px-8">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
          <Link
            href="/discover"
            className="text-xs font-medium text-[var(--fonts-100)] no-underline hover:opacity-70"
          >
            ← Back to Discovery
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-[var(--fonts-100)] no-underline"
          >
            <svg className="h-7 w-7">
              <use href="#discover-logo" />
            </svg>
            <span className="text-base font-medium">Barb Spa</span>
          </Link>
          <Link
            href="/auth/login"
            className="rounded-full border border-[var(--fonts-20)] px-4 py-1.5 text-xs font-medium text-[var(--fonts-100)] no-underline"
          >
            Sign In
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-8 sm:py-10 space-y-8">
        {/* Hero Profile Card */}
        <section className="overflow-hidden rounded-[2rem] border border-[var(--lines)] bg-[var(--secondbg)]">
          {provider.coverImageUrl && (
            <div className="relative h-56 sm:h-72 w-full bg-[var(--card-surface)]">
              <Image
                src={provider.coverImageUrl}
                alt={`${provider.displayName} cover`}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 1024px"
                className="object-cover"
              />
            </div>
          )}

          <div className="p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
              <div className="flex items-start gap-4">
                {provider.profileImageUrl && (
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full border border-[var(--lines)]">
                    <Image
                      src={provider.profileImageUrl}
                      alt={provider.displayName}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  </div>
                )}
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[var(--card-surface)] px-3 py-1 text-[11px] font-medium text-[var(--fonts-100)]">
                      {provider.providerType === 'business'
                        ? 'Registered Business'
                        : 'Independent Professional'}
                    </span>
                    {provider.verificationStatus === 'verified' && (
                      <span className="rounded-full bg-[var(--btn-bg)] px-3 py-1 text-[11px] font-semibold text-[var(--btn-ink)]">
                        Verified Provider
                      </span>
                    )}
                  </div>
                  <h1 className="mt-2 text-3xl sm:text-4xl font-normal tracking-[-0.03em] text-[var(--fonts-100)]">
                    {provider.displayName}
                  </h1>
                  <p className="mt-1 text-sm text-[var(--fonts-64)]">
                    {primaryLocation
                      ? `${primaryLocation.area}, ${primaryLocation.city}`
                      : 'Lagos, Nigeria'}
                    {provider.atHomeEnabled ? ' · Offers at-home visits' : ''}
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:items-end gap-2">
                {provider.ratingCount > 0 ? (
                  <div className="rounded-full bg-[var(--card-surface)] px-4 py-1.5 text-sm font-medium text-[var(--fonts-100)]">
                    ★ {provider.ratingAvg.toFixed(1)} ({provider.ratingCount}{' '}
                    reviews)
                  </div>
                ) : (
                  <span className="rounded-full bg-[var(--card-surface)] px-3.5 py-1 text-xs text-[var(--fonts-64)]">
                    New on Barb Spa
                  </span>
                )}
                <span className="text-xs text-[var(--fonts-64)]">
                  {provider.instantBookEnabled
                    ? 'Instant booking supported'
                    : 'Provider approval booking'}
                </span>
              </div>
            </div>

            {provider.bio && (
              <p className="mt-5 max-w-3xl text-sm leading-relaxed text-[var(--fonts-64)]">
                {provider.bio}
              </p>
            )}
          </div>
        </section>

        {/* Services & NGN Pricing */}
        <section className="rounded-[2rem] border border-[var(--lines)] bg-[var(--secondbg)] p-6 sm:p-8">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-2xl font-normal text-[var(--fonts-100)]">
              Services &amp; <span className="it text-[1.08em]">pricing</span>
            </h2>
            <span className="text-xs text-[var(--fonts-64)]">
              All prices in Nigerian Naira (₦)
            </span>
          </div>

          {provider.services.length > 0 ? (
            <div className="divide-y divide-[var(--lines)]">
              {provider.services.map((svc) => (
                <div
                  key={svc.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-medium text-[var(--fonts-100)]">
                        {svc.name}
                      </h3>
                      <span className="rounded-full bg-[var(--card-surface)] px-2.5 py-0.5 text-[11px] text-[var(--fonts-64)]">
                        {svc.durationMinutes} min
                      </span>
                      <span className="rounded-full bg-[var(--card-surface)] px-2.5 py-0.5 text-[11px] text-[var(--fonts-64)]">
                        {svc.bookingMode === 'instant'
                          ? 'Instant book'
                          : 'Approval required'}
                      </span>
                    </div>
                    {svc.description && (
                      <p className="mt-1 text-xs text-[var(--fonts-64)]">
                        {svc.description}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    {svc.isInStore && svc.inStorePriceKobo !== null && (
                      <div className="rounded-xl bg-[var(--card-surface)] px-3 py-2 text-xs">
                        <span className="block text-[10px] text-[var(--fonts-64)]">
                          In-store
                        </span>
                        <span className="font-semibold text-[var(--fonts-100)]">
                          {formatNairaFromKobo(svc.inStorePriceKobo)}
                        </span>
                      </div>
                    )}
                    {svc.isAtHome && svc.atHomePriceKobo !== null && (
                      <div className="rounded-xl bg-[var(--card-surface)] px-3 py-2 text-xs">
                        <span className="block text-[10px] text-[var(--fonts-64)]">
                          At-home
                        </span>
                        <span className="font-semibold text-[var(--fonts-100)]">
                          {formatNairaFromKobo(svc.atHomePriceKobo)}
                        </span>
                      </div>
                    )}
                    <Link
                      href={`/book/new?provider=${encodeURIComponent(provider.slug)}&service=${encodeURIComponent(svc.id)}`}
                      className="rounded-full bg-[var(--btn-bg)] px-4 py-2 text-xs font-semibold text-[var(--btn-ink)] no-underline hover:bg-[var(--accent)]"
                    >
                      Book →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[var(--fonts-64)]">
              No published services listed yet.
            </p>
          )}

          <div className="mt-6 rounded-2xl bg-[var(--card-surface)] p-4 text-xs text-[var(--fonts-64)]">
            Online slot holds, instant booking, and verified NGN Paystack checkout
            arrive in the next phase (Booking &amp; Payment Engine).
          </div>
        </section>

        {/* Portfolio Gallery (only approved items) */}
        {provider.portfolio.length > 0 && (
          <section className="rounded-[2rem] border border-[var(--lines)] bg-[var(--secondbg)] p-6 sm:p-8">
            <h2 className="mb-5 text-2xl font-normal text-[var(--fonts-100)]">
              Work <span className="it text-[1.08em]">portfolio</span>
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {provider.portfolio.map((item) => (
                <div
                  key={item.id}
                  className="relative aspect-square overflow-hidden rounded-2xl bg-[var(--card-surface)]"
                >
                  <Image
                    src={item.publicUrl}
                    alt={item.caption || `${provider.displayName} work`}
                    fill
                    sizes="(max-width: 768px) 50vw, 33vw"
                    className="object-cover"
                  />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Service Coverage & Reviews Placeholder (No fake reviews) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="rounded-[2rem] border border-[var(--lines)] bg-[var(--secondbg)] p-6">
            <h2 className="text-lg font-medium text-[var(--fonts-100)]">
              Service Areas
            </h2>
            {provider.serviceAreas.length > 0 ? (
              <ul className="mt-3 space-y-2 text-xs text-[var(--fonts-64)]">
                {provider.serviceAreas.map((sa) => (
                  <li key={sa.id} className="flex justify-between">
                    <span>
                      {sa.area}, {sa.city}
                    </span>
                    <span className="font-medium text-[var(--fonts-100)]">
                      {sa.travelFeeKobo > 0
                        ? `+${formatNairaFromKobo(sa.travelFeeKobo)} travel`
                        : 'Free travel'}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-xs text-[var(--fonts-64)]">
                {primaryLocation
                  ? `In-store appointments in ${primaryLocation.area}, ${primaryLocation.city}. Exact street address is shared after booking confirmation.`
                  : 'Lagos, Nigeria'}
              </p>
            )}
          </section>

          <section className="rounded-[2rem] border border-[var(--lines)] bg-[var(--secondbg)] p-6">
            <h2 className="text-lg font-medium text-[var(--fonts-100)]">
              Customer Reviews
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[var(--fonts-64)]">
              {provider.ratingCount > 0
                ? `${provider.ratingAvg.toFixed(1)} average from ${provider.ratingCount} completed bookings.`
                : 'No verified reviews yet. Only customers who complete a real booking can leave a review.'}
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
