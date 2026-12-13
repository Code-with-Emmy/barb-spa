import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DiscoverySearchView } from '@/components/discovery/DiscoverySearchView';
import {
  getDiscoveryBootstrap,
  listServiceCategories,
} from '@/lib/services/discovery-service';
import { parseDiscoverySearchParams } from '@/lib/validation/discovery';

export const dynamic = 'force-dynamic';

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({
  params,
}: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const categories = await listServiceCategories();
  const category = categories.find((item) => item.slug === slug);

  if (!category) {
    return {
      title: 'Category Not Found | Barb Spa',
    };
  }

  return {
    title: `${category.name} in Lagos | Barb Spa`,
    description:
      category.description ??
      `Discover verified ${category.name.toLowerCase()} specialists and businesses across Lagos on Barb Spa.`,
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: CategoryPageProps) {
  const { slug } = await params;
  const categories = await listServiceCategories();
  const category = categories.find((item) => item.slug === slug);

  if (!category) {
    notFound();
  }

  const resolvedSearchParams = await searchParams;
  const filters = parseDiscoverySearchParams({
    ...resolvedSearchParams,
    category: slug,
  });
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
