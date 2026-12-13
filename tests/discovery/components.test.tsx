// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { ProviderCard } from '@/components/discovery/ProviderCard';
import { DiscoverySearchView } from '@/components/discovery/DiscoverySearchView';
import type { DiscoveryProviderCard } from '@/lib/repositories/discovery-repository';

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
  }),
}));

vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock('next/image', () => ({
  default: ({ alt, src }: { alt: string; src: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt} src={src} />
  ),
}));

const sampleProvider: DiscoveryProviderCard = {
  id: 'prov-1',
  slug: 'lekki-sharp-studio',
  displayName: 'Lekki Sharp Studio',
  providerType: 'business',
  bio: 'Precision fades and hot towel shaves in Lekki Phase 1.',
  verificationStatus: 'verified',
  ratingAvg: 4.9,
  ratingCount: 24,
  completedBookingsCount: 80,
  instantBookEnabled: true,
  atHomeEnabled: true,
  profileImageUrl: null,
  coverImageUrl: null,
  primaryArea: 'Lekki Phase 1',
  primaryCity: 'Lagos',
  startingPriceKobo: 1500000,
  categories: [{ name: 'Barbershops & Barbers', slug: 'barbershops-barbers' }],
  servicesPreview: [
    {
      id: 'svc-1',
      name: 'Executive Fade',
      durationMinutes: 45,
      inStorePriceKobo: 1500000,
      atHomePriceKobo: 2500000,
    },
  ],
};

describe('Discovery UI components', () => {
  it('renders a provider card with NGN pricing, verification badge, and profile link', () => {
    render(<ProviderCard provider={sampleProvider} />);

    expect(screen.getByText('Lekki Sharp Studio')).toBeInTheDocument();
    expect(screen.getByText('Verified')).toBeInTheDocument();
    expect(screen.getByText('Business')).toBeInTheDocument();
    expect(screen.getAllByText(/₦15,000/).length).toBeGreaterThan(0);
    expect(screen.getByRole('link')).toHaveAttribute(
      'href',
      '/discover/lekki-sharp-studio',
    );
  });

  it('renders an honest empty state when no providers match yet', () => {
    render(
      <DiscoverySearchView
        categories={[
          {
            id: 'cat-1',
            name: 'Barbershops & Barbers',
            slug: 'barbershops-barbers',
            description: null,
            icon: 'scissors',
            sortOrder: 1,
          },
        ]}
        areas={[
          {
            id: 'area-1',
            city: 'Lagos',
            area: 'Lekki Phase 1',
            slug: 'lekki-phase-1',
            state: 'Lagos',
          },
        ]}
        results={{
          items: [],
          total: 0,
          page: 1,
          limit: 12,
          totalPages: 0,
          configured: false,
        }}
        filters={{
          q: '',
          category: '',
          area: '',
          mode: 'all',
          providerType: 'all',
          bookingMode: 'all',
          sort: 'recommended',
          page: 1,
          limit: 12,
        }}
      />,
    );

    expect(screen.getByText(/Discovery is ready for live supply/i)).toBeInTheDocument();
    expect(screen.getByText(/Barbershops & Barbers/)).toBeInTheDocument();
  });
});
