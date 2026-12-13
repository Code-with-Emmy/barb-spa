import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ProviderProfileView } from '@/components/discovery/ProviderProfileView';
import { getPublishedProviderBySlug } from '@/lib/services/discovery-service';
import { providerSlugSchema } from '@/lib/validation/discovery';

export const dynamic = 'force-dynamic';

interface ProviderPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ProviderPageProps): Promise<Metadata> {
  const { slug } = await params;
  const parsedSlug = providerSlugSchema.safeParse(slug);
  if (!parsedSlug.success) {
    return {
      title: 'Provider Not Found | Barb Spa',
    };
  }

  const provider = await getPublishedProviderBySlug(parsedSlug.data);
  if (!provider) {
    return {
      title: 'Provider Not Found | Barb Spa',
    };
  }

  const primaryArea =
    provider.locations.find((loc) => loc.isPrimary)?.area ??
    provider.locations[0]?.area ??
    provider.serviceAreas[0]?.area ??
    'Lagos';

  return {
    title: `${provider.displayName} — ${primaryArea} | Barb Spa`,
    description:
      provider.bio ||
      `Explore services, NGN pricing, and booking options for ${provider.displayName} on Barb Spa.`,
  };
}

export default async function ProviderProfilePage({ params }: ProviderPageProps) {
  const { slug } = await params;
  const parsedSlug = providerSlugSchema.safeParse(slug);
  if (!parsedSlug.success) {
    notFound();
  }

  const provider = await getPublishedProviderBySlug(parsedSlug.data);
  if (!provider) {
    notFound();
  }

  return <ProviderProfileView provider={provider} />;
}
