import Image from 'next/image';
import Link from 'next/link';
import type { DiscoveryProviderCard } from '@/lib/repositories/discovery-repository';
import { formatNairaFromKobo } from '@/lib/format/currency';

export function ProviderCard({
  provider,
}: {
  provider: DiscoveryProviderCard;
}) {
  const heroSrc = provider.coverImageUrl || provider.profileImageUrl;

  return (
    <Link
      href={`/discover/${provider.slug}`}
      className="group flex flex-col justify-between overflow-hidden rounded-[1.75rem] border border-[var(--lines)] bg-[var(--card-surface)] transition-all hover:border-[var(--accent)] hover:shadow-lg no-underline"
    >
      <div>
        <div className="relative h-52 w-full overflow-hidden bg-[var(--secondbg)]">
          {heroSrc ? (
            <Image
              src={heroSrc}
              alt={provider.displayName}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              className="object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-2xl font-medium text-[var(--fonts-50)]">
              {provider.displayName.charAt(0)}
            </div>
          )}

          <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
            <span className="rounded-full bg-[var(--mainbg)]/90 px-2.5 py-1 text-[11px] font-medium text-[var(--fonts-100)] backdrop-blur-sm">
              {provider.providerType === 'business'
                ? 'Business'
                : 'Independent Pro'}
            </span>
            {provider.verificationStatus === 'verified' && (
              <span className="rounded-full bg-[var(--btn-bg)] px-2.5 py-1 text-[11px] font-semibold text-[var(--btn-ink)]">
                Verified
              </span>
            )}
          </div>
        </div>

        <div className="p-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-lg font-medium tracking-[-0.02em] text-[var(--fonts-100)]">
                {provider.displayName}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--fonts-64)]">
                {[provider.primaryArea, provider.primaryCity]
                  .filter(Boolean)
                  .join(', ') || 'Lagos, Nigeria'}
              </p>
            </div>

            {provider.ratingCount > 0 && (
              <div className="shrink-0 rounded-full bg-[var(--secondbg)] px-2.5 py-1 text-xs font-medium text-[var(--fonts-100)]">
                ★ {provider.ratingAvg.toFixed(1)} ({provider.ratingCount})
              </div>
            )}
          </div>

          {provider.bio && (
            <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-[var(--fonts-64)]">
              {provider.bio}
            </p>
          )}

          {provider.servicesPreview.length > 0 && (
            <ul className="mt-4 space-y-1.5 border-t border-[var(--lines)] pt-3">
              {provider.servicesPreview.map((svc) => {
                const price = svc.inStorePriceKobo ?? svc.atHomePriceKobo;
                return (
                  <li
                    key={svc.id}
                    className="flex items-center justify-between gap-2 text-xs text-[var(--fonts-100)]"
                  >
                    <span className="truncate">{svc.name}</span>
                    <span className="shrink-0 font-medium text-[var(--fonts-64)]">
                      {price !== null ? formatNairaFromKobo(price) : 'Quote'} ·{' '}
                      {svc.durationMinutes}m
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-[var(--lines)] bg-[var(--secondbg)]/60 px-5 py-3 text-xs">
        <div className="flex items-center gap-2 text-[var(--fonts-64)]">
          <span>
            {provider.startingPriceKobo !== null
              ? `From ${formatNairaFromKobo(provider.startingPriceKobo)}`
              : 'View menu'}
          </span>
          {provider.atHomeEnabled && (
            <span className="rounded-full border border-[var(--lines)] px-2 py-0.5 text-[10px] font-medium text-[var(--fonts-100)]">
              At-home
            </span>
          )}
        </div>
        <span className="font-medium text-[var(--fonts-100)] group-hover:underline">
          View profile →
        </span>
      </div>
    </Link>
  );
}
