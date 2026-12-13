import { notFound } from 'next/navigation';
import { getAuthContext } from '@/lib/auth-server';
import { getPublishedProviderBySlug } from '@/lib/services/discovery-service';
import { MarketplaceBookingFlow } from '@/components/booking/MarketplaceBookingFlow';

export const dynamic = 'force-dynamic';

export default async function NewMarketplaceBookingPage({
  searchParams,
}: {
  searchParams: Promise<{ provider?: string; service?: string }>;
}) {
  const { provider: slug, service: serviceId } = await searchParams;
  if (!slug) {
    notFound();
  }

  const [provider, auth] = await Promise.all([
    getPublishedProviderBySlug(slug),
    getAuthContext(),
  ]);

  if (!provider) {
    notFound();
  }

  return (
    <MarketplaceBookingFlow
      provider={provider}
      initialServiceId={serviceId}
      isAuthenticated={Boolean(auth.user)}
    />
  );
}
