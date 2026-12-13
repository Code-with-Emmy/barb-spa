import 'server-only';

import {
  getPublishedProviderBySlug,
  listMarketplaceAreas,
  listServiceCategories,
  searchPublishedProviders,
} from '@/lib/repositories/discovery-repository';
import type { DiscoveryQueryInput } from '@/lib/validation/discovery';

export async function getDiscoveryBootstrap(filters: DiscoveryQueryInput) {
  const [categories, areas, results] = await Promise.all([
    listServiceCategories(),
    listMarketplaceAreas(),
    searchPublishedProviders(filters),
  ]);

  return {
    categories,
    areas,
    results,
  };
}

export {
  listServiceCategories,
  listMarketplaceAreas,
  searchPublishedProviders,
  getPublishedProviderBySlug,
};
