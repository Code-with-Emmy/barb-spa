import type { Metadata } from 'next';
import { DiscoverySearchView } from '@/components/discovery/DiscoverySearchView';
import { getDiscoveryBootstrap } from '@/lib/services/discovery-service';
import { parseDiscoverySearchParams } from '@/lib/validation/discovery';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Discover Beauty & Personal Care in Lagos | Barb Spa',
  description:
    'Browse verified barbers, hair salons, skincare spas, nail technicians, and makeup artists across Lagos. Compare NGN pricing for in-store and at-home sessions.',
};

interface DiscoverPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function DiscoverPage({ searchParams }: DiscoverPageProps) {
  const resolvedSearchParams = await searchParams;
  const filters = parseDiscoverySearchParams(resolvedSearchParams);
  const bootstrap = await getDiscoveryBootstrap(filters);

  return (
    <DiscoverySearchView
      categories={bootstrap.categories}
      areas={bootstrap.areas}
      results={bootstrap.results}
      filters={filters}
    />
  );
}
