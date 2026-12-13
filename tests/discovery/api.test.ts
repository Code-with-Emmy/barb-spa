// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockSearchPublishedProviders = vi.fn();
const mockGetPublishedProviderBySlug = vi.fn();
const mockListServiceCategories = vi.fn();
const mockListMarketplaceAreas = vi.fn();

vi.mock('@/lib/services/discovery-service', () => ({
  searchPublishedProviders: (...args: unknown[]) =>
    mockSearchPublishedProviders(...args),
  getPublishedProviderBySlug: (...args: unknown[]) =>
    mockGetPublishedProviderBySlug(...args),
  listServiceCategories: (...args: unknown[]) =>
    mockListServiceCategories(...args),
  listMarketplaceAreas: (...args: unknown[]) =>
    mockListMarketplaceAreas(...args),
}));

import { GET as getProviders } from '@/app/api/discovery/providers/route';
import { GET as getProviderBySlug } from '@/app/api/discovery/providers/[slug]/route';
import { GET as getCategories } from '@/app/api/discovery/categories/route';
import { GET as getAreas } from '@/app/api/discovery/areas/route';

describe('Discovery API endpoints', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 200 and search results from /api/discovery/providers', async () => {
    mockSearchPublishedProviders.mockResolvedValueOnce({
      items: [],
      total: 0,
      page: 1,
      limit: 12,
      totalPages: 0,
      configured: true,
    });

    const req = new Request(
      'http://localhost/api/discovery/providers?category=barbershops-barbers&mode=in_store',
    );
    const res = await getProviders(req);
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.configured).toBe(true);
    expect(mockSearchPublishedProviders).toHaveBeenCalledWith(
      expect.objectContaining({
        category: 'barbershops-barbers',
        mode: 'in_store',
      }),
    );
  });

  it('returns 400 on invalid /api/discovery/providers query parameters', async () => {
    const req = new Request(
      'http://localhost/api/discovery/providers?minPriceNgn=-500',
    );
    const res = await getProviders(req);
    expect(res.status).toBe(400);
    expect(mockSearchPublishedProviders).not.toHaveBeenCalled();
  });

  it('returns 400 for malformed slug and 404 when provider is missing', async () => {
    const badRes = await getProviderBySlug(
      new Request('http://localhost/api/discovery/providers/INVALID!'),
      { params: Promise.resolve({ slug: 'INVALID!' }) },
    );
    expect(badRes.status).toBe(400);

    mockGetPublishedProviderBySlug.mockResolvedValueOnce(null);
    const missingRes = await getProviderBySlug(
      new Request('http://localhost/api/discovery/providers/unknown-studio'),
      { params: Promise.resolve({ slug: 'unknown-studio' }) },
    );
    expect(missingRes.status).toBe(404);
  });

  it('returns categories and areas from config endpoints', async () => {
    mockListServiceCategories.mockResolvedValueOnce([
      {
        id: 'cat-1',
        name: 'Barbershops & Barbers',
        slug: 'barbershops-barbers',
        description: null,
        icon: 'scissors',
        sortOrder: 1,
      },
    ]);
    mockListMarketplaceAreas.mockResolvedValueOnce([
      {
        id: 'area-1',
        city: 'Lagos',
        area: 'Lekki Phase 1',
        slug: 'lekki-phase-1',
        state: 'Lagos',
      },
    ]);

    const catRes = await getCategories();
    const areaRes = await getAreas();

    expect(catRes.status).toBe(200);
    expect((await catRes.json()).categories).toHaveLength(1);
    expect(areaRes.status).toBe(200);
    expect((await areaRes.json()).areas).toHaveLength(1);
  });
});
