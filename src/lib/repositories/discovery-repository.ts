import 'server-only';

import { createServerSupabaseClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import type { DiscoveryQueryInput } from '@/lib/validation/discovery';
import { nairaToKobo } from '@/lib/format/currency';
import type {
  BookingMode,
  ProviderType,
  VerificationStatus,
} from '@/types/database';

export type CategorySummary = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  sortOrder: number;
};

export type AreaSummary = {
  id: string;
  city: string;
  area: string;
  slug: string;
  state: string;
};

export type DiscoveryServiceSummary = {
  id: string;
  name: string;
  slug: string | null;
  description: string | null;
  categoryId: string | null;
  categoryName: string | null;
  categorySlug: string | null;
  durationMinutes: number;
  inStorePriceKobo: number | null;
  atHomePriceKobo: number | null;
  atHomeTravelFeeKobo: number;
  depositType: 'none' | 'fixed' | 'percentage';
  depositFixedKobo: number | null;
  depositPercentage: number | null;
  bookingMode: BookingMode;
  isInStore: boolean;
  isAtHome: boolean;
};

export type DiscoveryProviderCard = {
  id: string;
  slug: string;
  displayName: string;
  providerType: ProviderType;
  bio: string | null;
  verificationStatus: VerificationStatus;
  ratingAvg: number;
  ratingCount: number;
  completedBookingsCount: number;
  instantBookEnabled: boolean;
  atHomeEnabled: boolean;
  profileImageUrl: string | null;
  coverImageUrl: string | null;
  primaryArea: string | null;
  primaryCity: string | null;
  startingPriceKobo: number | null;
  categories: { name: string; slug: string }[];
  servicesPreview: {
    id: string;
    name: string;
    durationMinutes: number;
    inStorePriceKobo: number | null;
    atHomePriceKobo: number | null;
  }[];
};

export type DiscoveryProviderProfile = {
  id: string;
  slug: string;
  displayName: string;
  providerType: ProviderType;
  bio: string | null;
  verificationStatus: VerificationStatus;
  ratingAvg: number;
  ratingCount: number;
  completedBookingsCount: number;
  responseTimeMinutes: number | null;
  instantBookEnabled: boolean;
  atHomeEnabled: boolean;
  profileImageUrl: string | null;
  coverImageUrl: string | null;
  languages: string[];
  amenities: string[];
  locations: {
    id: string;
    name: string;
    area: string;
    city: string;
    state: string;
    isPrimary: boolean;
  }[];
  serviceAreas: {
    id: string;
    city: string;
    area: string;
    travelFeeKobo: number;
    minimumBookingKobo: number;
  }[];
  portfolio: {
    id: string;
    publicUrl: string;
    caption: string | null;
    isCover: boolean;
  }[];
  services: DiscoveryServiceSummary[];
};

export type DiscoverySearchResult = {
  items: DiscoveryProviderCard[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  configured: boolean;
};

// Launch taxonomy configuration (categories & Lagos areas only — never fake providers)
const CONFIG_CATEGORIES: CategorySummary[] = [
  {
    id: 'cat-barbers',
    name: 'Barbershops & Barbers',
    slug: 'barbershops-barbers',
    description: 'Precision haircuts, fades, beard sculpting, and hot-towel shaves.',
    icon: 'scissors',
    sortOrder: 1,
  },
  {
    id: 'cat-hair',
    name: 'Hair Salons & Stylists',
    slug: 'hair-salons-stylists',
    description: 'Braids, weaves, silk presses, locs, colouring, and hair treatments.',
    icon: 'sparkles',
    sortOrder: 2,
  },
  {
    id: 'cat-spa',
    name: 'Spas & Skincare',
    slug: 'spas-skincare',
    description: 'Facials, body scrubs, steaming, and restorative skin therapy.',
    icon: 'droplets',
    sortOrder: 3,
  },
  {
    id: 'cat-nails',
    name: 'Nail Technicians & Salons',
    slug: 'nail-technicians-salons',
    description: 'Manicures, pedicures, acrylics, BIAB, and gel nail art.',
    icon: 'hand',
    sortOrder: 4,
  },
  {
    id: 'cat-massage',
    name: 'Massage Therapy',
    slug: 'massage-therapy',
    description: 'Deep tissue, Swedish, hot stone, and sports recovery massage.',
    icon: 'heart',
    sortOrder: 5,
  },
  {
    id: 'cat-makeup',
    name: 'Makeup Artists',
    slug: 'makeup-artists',
    description: 'Bridal, editorial, soft-glam, and event makeup.',
    icon: 'palette',
    sortOrder: 6,
  },
  {
    id: 'cat-lash',
    name: 'Lash & Brow',
    slug: 'lash-brow',
    description: 'Lash extensions, lifts, brow lamination, and microblading.',
    icon: 'eye',
    sortOrder: 7,
  },
];

const CONFIG_AREAS: AreaSummary[] = [
  { id: 'area-lekki-1', city: 'Lagos', area: 'Lekki Phase 1', slug: 'lagos-lekki-phase-1', state: 'Lagos' },
  { id: 'area-vi', city: 'Lagos', area: 'Victoria Island', slug: 'lagos-victoria-island', state: 'Lagos' },
  { id: 'area-ikoyi', city: 'Lagos', area: 'Ikoyi', slug: 'lagos-ikoyi', state: 'Lagos' },
  { id: 'area-ikeja', city: 'Lagos', area: 'Ikeja', slug: 'lagos-ikeja', state: 'Lagos' },
  { id: 'area-yaba', city: 'Lagos', area: 'Yaba', slug: 'lagos-yaba', state: 'Lagos' },
  { id: 'area-surulere', city: 'Lagos', area: 'Surulere', slug: 'lagos-surulere', state: 'Lagos' },
  { id: 'area-ajah', city: 'Lagos', area: 'Ajah', slug: 'lagos-ajah', state: 'Lagos' },
  { id: 'area-gbagada', city: 'Lagos', area: 'Gbagada', slug: 'lagos-gbagada', state: 'Lagos' },
];

export async function listServiceCategories(): Promise<CategorySummary[]> {
  if (!isSupabaseConfigured) {
    return CONFIG_CATEGORIES;
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from('service_categories')
      .select('id, name, slug, description, icon, sort_order')
      .eq('is_active', true)
      .order('sort_order', { ascending: true });

    if (error || !data || data.length === 0) {
      return CONFIG_CATEGORIES;
    }

    return data.map((row) => ({
      id: row.id,
      name: row.name,
      slug: row.slug,
      description: row.description,
      icon: row.icon,
      sortOrder: row.sort_order,
    }));
  } catch {
    return CONFIG_CATEGORIES;
  }
}

export async function listMarketplaceAreas(): Promise<AreaSummary[]> {
  if (!isSupabaseConfigured) {
    return CONFIG_AREAS;
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from('marketplace_areas')
      .select('id, city, area, slug, state')
      .eq('is_active', true)
      .order('sort_order', { ascending: true });

    if (error || !data || data.length === 0) {
      return CONFIG_AREAS;
    }

    return data;
  } catch {
    return CONFIG_AREAS;
  }
}

function getEffectiveServicePriceKobo(
  svc: {
    in_store_price_kobo: number | null;
    at_home_price_kobo: number | null;
    price: number;
    is_in_store: boolean;
    is_at_home: boolean;
  },
  mode: 'all' | 'in_store' | 'at_home',
): number | null {
  const inStore =
    svc.in_store_price_kobo ??
    (svc.is_in_store && svc.price > 0 ? Math.round(Number(svc.price) * 100) : null);
  const atHome = svc.at_home_price_kobo;

  if (mode === 'in_store') return inStore;
  if (mode === 'at_home') return atHome;
  const candidates = [inStore, atHome].filter(
    (v): v is number => v !== null && v >= 0,
  );
  return candidates.length > 0 ? Math.min(...candidates) : null;
}

export async function searchPublishedProviders(
  filters: DiscoveryQueryInput,
): Promise<DiscoverySearchResult> {
  if (!isSupabaseConfigured) {
    return {
      items: [],
      total: 0,
      page: filters.page,
      limit: filters.limit,
      totalPages: 0,
      configured: false,
    };
  }

  const supabase = await createServerSupabaseClient();

  let query = supabase
    .from('providers')
    .select(
      'id, slug, display_name, provider_type, bio, verification_status, rating_avg, rating_count, completed_bookings_count, instant_book_enabled, at_home_enabled, profile_image_url, cover_image_url, published_at',
    )
    .eq('status', 'approved')
    .not('published_at', 'is', null);

  if (filters.providerType !== 'all') {
    query = query.eq('provider_type', filters.providerType);
  }
  if (filters.mode === 'at_home') {
    query = query.eq('at_home_enabled', true);
  }
  if (filters.bookingMode === 'instant') {
    query = query.eq('instant_book_enabled', true);
  }
  if (filters.minRating !== undefined && filters.minRating > 0) {
    query = query.gte('rating_avg', filters.minRating);
  }

  const { data: providers, error } = await query;
  if (error || !providers || providers.length === 0) {
    return {
      items: [],
      total: 0,
      page: filters.page,
      limit: filters.limit,
      totalPages: 0,
      configured: true,
    };
  }

  const providerIds = providers.map((p) => p.id);

  const [
    { data: locations },
    { data: serviceAreas },
    { data: services },
    { data: categories },
  ] = await Promise.all([
    supabase
      .from('provider_locations')
      .select('provider_id, area, city, is_primary, is_active')
      .in('provider_id', providerIds)
      .eq('is_active', true),
    supabase
      .from('provider_service_areas')
      .select('provider_id, area, city, is_active')
      .in('provider_id', providerIds)
      .eq('is_active', true),
    supabase
      .from('services')
      .select(
        'id, provider_id, category_id, name, description, price, duration, duration_minutes, in_store_price_kobo, at_home_price_kobo, booking_mode, is_in_store, is_at_home, is_published, is_active',
      )
      .in('provider_id', providerIds)
      .eq('is_active', true)
      .eq('is_published', true),
    supabase
      .from('service_categories')
      .select('id, name, slug')
      .eq('is_active', true),
  ]);

  const catMap = new Map(
    (categories ?? []).map((c) => [c.id, { name: c.name, slug: c.slug }]),
  );

  const qLower = filters.q?.toLowerCase() ?? '';
  const areaLower = filters.area?.toLowerCase() ?? '';
  const cityLower = filters.city?.toLowerCase() ?? '';
  const minKobo =
    filters.minPriceNgn !== undefined ? nairaToKobo(filters.minPriceNgn) : null;
  const maxKobo =
    filters.maxPriceNgn !== undefined ? nairaToKobo(filters.maxPriceNgn) : null;

  const cards: DiscoveryProviderCard[] = [];

  for (const p of providers) {
    const pLocs = (locations ?? []).filter((l) => l.provider_id === p.id);
    const pAreas = (serviceAreas ?? []).filter((a) => a.provider_id === p.id);
    const pServices = (services ?? []).filter((s) => s.provider_id === p.id);

    // Filter by area/city across physical locations & at-home service areas
    if (areaLower) {
      const matchesArea =
        pLocs.some((l) => l.area.toLowerCase().includes(areaLower)) ||
        pAreas.some((a) => a.area.toLowerCase().includes(areaLower));
      if (!matchesArea) continue;
    }

    if (cityLower) {
      const matchesCity =
        pLocs.some((l) => l.city.toLowerCase() === cityLower) ||
        pAreas.some((a) => a.city.toLowerCase() === cityLower);
      if (!matchesCity) continue;
    }

    // Filter services by mode, category, bookingMode, and price range
    const matchingServices = pServices.filter((s) => {
      if (filters.mode === 'in_store' && !s.is_in_store) return false;
      if (filters.mode === 'at_home' && !s.is_at_home) return false;
      if (filters.bookingMode !== 'all' && s.booking_mode !== filters.bookingMode) {
        return false;
      }
      if (filters.category) {
        const cat = s.category_id ? catMap.get(s.category_id) : null;
        if (!cat || cat.slug !== filters.category) return false;
      }
      const priceKobo = getEffectiveServicePriceKobo(s, filters.mode);
      if (minKobo !== null && (priceKobo === null || priceKobo < minKobo)) {
        return false;
      }
      if (maxKobo !== null && (priceKobo === null || priceKobo > maxKobo)) {
        return false;
      }
      return true;
    });

    // If category/mode/price filters are active, require at least one matching service
    const hasServiceFilters = Boolean(
      filters.category ||
        filters.mode !== 'all' ||
        filters.bookingMode !== 'all' ||
        minKobo !== null ||
        maxKobo !== null,
    );
    if (hasServiceFilters && matchingServices.length === 0) {
      continue;
    }

    const relevantServices =
      matchingServices.length > 0 ? matchingServices : pServices;

    // Text search across provider name, bio, and service names/descriptions
    if (qLower) {
      const matchesText =
        p.display_name.toLowerCase().includes(qLower) ||
        (p.bio?.toLowerCase().includes(qLower) ?? false) ||
        relevantServices.some(
          (s) =>
            s.name.toLowerCase().includes(qLower) ||
            (s.description?.toLowerCase().includes(qLower) ?? false),
        );
      if (!matchesText) continue;
    }

    const prices = relevantServices
      .map((s) => getEffectiveServicePriceKobo(s, filters.mode))
      .filter((v): v is number => v !== null);
    const startingPriceKobo = prices.length > 0 ? Math.min(...prices) : null;

    const primaryLoc = pLocs.find((l) => l.is_primary) ?? pLocs[0];
    const primaryAreaFallback = pAreas[0];

    const categorySet = new Map<string, { name: string; slug: string }>();
    for (const s of pServices) {
      if (s.category_id) {
        const cat = catMap.get(s.category_id);
        if (cat) categorySet.set(cat.slug, cat);
      }
    }

    cards.push({
      id: p.id,
      slug: p.slug,
      displayName: p.display_name,
      providerType: p.provider_type,
      bio: p.bio,
      verificationStatus: p.verification_status,
      ratingAvg: Number(p.rating_avg ?? 0),
      ratingCount: p.rating_count ?? 0,
      completedBookingsCount: p.completed_bookings_count ?? 0,
      instantBookEnabled: p.instant_book_enabled,
      atHomeEnabled: p.at_home_enabled,
      profileImageUrl: p.profile_image_url,
      coverImageUrl: p.cover_image_url,
      primaryArea: primaryLoc?.area ?? primaryAreaFallback?.area ?? null,
      primaryCity: primaryLoc?.city ?? primaryAreaFallback?.city ?? null,
      startingPriceKobo,
      categories: Array.from(categorySet.values()),
      servicesPreview: relevantServices.slice(0, 3).map((s) => ({
        id: s.id,
        name: s.name,
        durationMinutes: s.duration_minutes ?? s.duration,
        inStorePriceKobo:
          s.in_store_price_kobo ??
          (s.is_in_store && s.price > 0 ? Math.round(Number(s.price) * 100) : null),
        atHomePriceKobo: s.at_home_price_kobo,
      })),
    });
  }

  // Sort results
  cards.sort((a, b) => {
    if (filters.sort === 'rating') {
      return b.ratingAvg - a.ratingAvg || b.ratingCount - a.ratingCount;
    }
    if (filters.sort === 'price_asc') {
      return (
        (a.startingPriceKobo ?? Number.MAX_SAFE_INTEGER) -
        (b.startingPriceKobo ?? Number.MAX_SAFE_INTEGER)
      );
    }
    if (filters.sort === 'price_desc') {
      return (b.startingPriceKobo ?? 0) - (a.startingPriceKobo ?? 0);
    }
    // recommended: verified first, then rating, then completed bookings
    const verA = a.verificationStatus === 'verified' ? 1 : 0;
    const verB = b.verificationStatus === 'verified' ? 1 : 0;
    return (
      verB - verA ||
      b.ratingAvg - a.ratingAvg ||
      b.completedBookingsCount - a.completedBookingsCount
    );
  });

  const total = cards.length;
  const totalPages = total === 0 ? 0 : Math.ceil(total / filters.limit);
  const start = (filters.page - 1) * filters.limit;
  const paged = cards.slice(start, start + filters.limit);

  return {
    items: paged,
    total,
    page: filters.page,
    limit: filters.limit,
    totalPages,
    configured: true,
  };
}

export async function getPublishedProviderBySlug(
  slug: string,
): Promise<DiscoveryProviderProfile | null> {
  if (!isSupabaseConfigured) {
    return null;
  }

  const supabase = await createServerSupabaseClient();
  const { data: provider, error } = await supabase
    .from('providers')
    .select(
      'id, slug, display_name, provider_type, bio, verification_status, rating_avg, rating_count, completed_bookings_count, response_time_minutes, instant_book_enabled, at_home_enabled, profile_image_url, cover_image_url, languages, amenities',
    )
    .eq('slug', slug)
    .eq('status', 'approved')
    .not('published_at', 'is', null)
    .maybeSingle();

  if (error || !provider) {
    return null;
  }

  const [
    { data: locations },
    { data: serviceAreas },
    { data: portfolio },
    { data: services },
    { data: categories },
  ] = await Promise.all([
    supabase
      .from('provider_locations')
      .select('id, name, area, city, state, is_primary')
      .eq('provider_id', provider.id)
      .eq('is_active', true)
      .order('is_primary', { ascending: false }),
    supabase
      .from('provider_service_areas')
      .select('id, city, area, travel_fee_kobo, minimum_booking_kobo')
      .eq('provider_id', provider.id)
      .eq('is_active', true),
    supabase
      .from('portfolio_media')
      .select('id, public_url, caption, is_cover')
      .eq('provider_id', provider.id)
      .eq('moderation_status', 'approved')
      .order('sort_order', { ascending: true }),
    supabase
      .from('services')
      .select(
        'id, name, slug, description, category_id, price, duration, duration_minutes, in_store_price_kobo, at_home_price_kobo, at_home_travel_fee_kobo, deposit_type, deposit_fixed_kobo, deposit_percentage, booking_mode, is_in_store, is_at_home',
      )
      .eq('provider_id', provider.id)
      .eq('is_active', true)
      .eq('is_published', true),
    supabase
      .from('service_categories')
      .select('id, name, slug')
      .eq('is_active', true),
  ]);

  const catMap = new Map(
    (categories ?? []).map((c) => [c.id, { name: c.name, slug: c.slug }]),
  );

  return {
    id: provider.id,
    slug: provider.slug,
    displayName: provider.display_name,
    providerType: provider.provider_type,
    bio: provider.bio,
    verificationStatus: provider.verification_status,
    ratingAvg: Number(provider.rating_avg ?? 0),
    ratingCount: provider.rating_count ?? 0,
    completedBookingsCount: provider.completed_bookings_count ?? 0,
    responseTimeMinutes: provider.response_time_minutes,
    instantBookEnabled: provider.instant_book_enabled,
    atHomeEnabled: provider.at_home_enabled,
    profileImageUrl: provider.profile_image_url,
    coverImageUrl: provider.cover_image_url,
    languages: provider.languages ?? ['English'],
    amenities: provider.amenities ?? [],
    locations: (locations ?? []).map((l) => ({
      id: l.id,
      name: l.name,
      area: l.area,
      city: l.city,
      state: l.state,
      isPrimary: l.is_primary,
    })),
    serviceAreas: (serviceAreas ?? []).map((a) => ({
      id: a.id,
      city: a.city,
      area: a.area,
      travelFeeKobo: a.travel_fee_kobo,
      minimumBookingKobo: a.minimum_booking_kobo,
    })),
    portfolio: (portfolio ?? []).map((m) => ({
      id: m.id,
      publicUrl: m.public_url,
      caption: m.caption,
      isCover: m.is_cover,
    })),
    services: (services ?? []).map((s) => {
      const cat = s.category_id ? catMap.get(s.category_id) : null;
      return {
        id: s.id,
        name: s.name,
        slug: s.slug,
        description: s.description,
        categoryId: s.category_id,
        categoryName: cat?.name ?? null,
        categorySlug: cat?.slug ?? null,
        durationMinutes: s.duration_minutes ?? s.duration,
        inStorePriceKobo:
          s.in_store_price_kobo ??
          (s.is_in_store && s.price > 0 ? Math.round(Number(s.price) * 100) : null),
        atHomePriceKobo: s.at_home_price_kobo,
        atHomeTravelFeeKobo: s.at_home_travel_fee_kobo,
        depositType: s.deposit_type,
        depositFixedKobo: s.deposit_fixed_kobo,
        depositPercentage: s.deposit_percentage,
        bookingMode: s.booking_mode,
        isInStore: s.is_in_store,
        isAtHome: s.is_at_home,
      };
    }),
  };
}
