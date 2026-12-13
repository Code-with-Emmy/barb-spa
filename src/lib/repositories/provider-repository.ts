import 'server-only';

import { createServerSupabaseClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { nairaToKobo } from '@/lib/format/currency';
import type {
  AvailabilityExceptionInput,
  AvailabilityRuleInput,
  PortfolioMediaInput,
  ProviderDraftInput,
  ProviderLocationInput,
  ProviderServiceAreaInput,
  ProviderServiceInput,
  VerificationSubmissionInput,
} from '@/lib/validation/provider';
import type {
  Provider,
  ProviderLocation,
  ProviderMemberRole,
  ProviderServiceArea,
  MarketplaceService,
  PortfolioMedia,
  Database,
} from '@/types/database';
import type { DiscoveryProviderProfile } from './discovery-repository';

export type ProviderAvailabilityRuleRow =
  Database['public']['Tables']['provider_availability_rules']['Row'];

export type ProviderAvailabilityExceptionRow =
  Database['public']['Tables']['provider_availability_exceptions']['Row'];

export type ProviderVerificationRow =
  Database['public']['Tables']['provider_verifications']['Row'];

export type ProviderMemberSummary = {
  id: string;
  profileId: string;
  role: ProviderMemberRole;
  displayTitle: string | null;
  isActive: boolean;
  fullName: string | null;
  email: string | null;
};

export type ProviderWorkspace = {
  configured: boolean;
  provider: Provider | null;
  membershipRole: ProviderMemberRole | null;
  locations: ProviderLocation[];
  serviceAreas: ProviderServiceArea[];
  services: MarketplaceService[];
  availabilityRules: ProviderAvailabilityRuleRow[];
  availabilityExceptions: ProviderAvailabilityExceptionRow[];
  verifications: ProviderVerificationRow[];
  portfolio: PortfolioMedia[];
  members: ProviderMemberSummary[];
};

const EMPTY_WORKSPACE = (configured: boolean): ProviderWorkspace => ({
  configured,
  provider: null,
  membershipRole: null,
  locations: [],
  serviceAreas: [],
  services: [],
  availabilityRules: [],
  availabilityExceptions: [],
  verifications: [],
  portfolio: [],
  members: [],
});

async function requireClient() {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured in this environment.');
  }
  return createServerSupabaseClient();
}

async function assertProviderManager(
  providerId: string,
  profileId: string,
): Promise<ProviderMemberRole> {
  const supabase = await requireClient();

  const { data: provider } = await supabase
    .from('providers')
    .select('id, owner_profile_id')
    .eq('id', providerId)
    .maybeSingle();

  if (!provider) {
    throw new Error('Provider workspace not found.');
  }

  if (provider.owner_profile_id === profileId) {
    return 'owner';
  }

  const { data: member } = await supabase
    .from('provider_members')
    .select('role, is_active')
    .eq('provider_id', providerId)
    .eq('profile_id', profileId)
    .maybeSingle();

  if (!member || !member.is_active || !['owner', 'manager'].includes(member.role)) {
    throw new Error('Only provider owners or managers can modify this workspace.');
  }

  return member.role;
}

export async function getProviderWorkspaceForUser(
  profileId: string,
): Promise<ProviderWorkspace> {
  if (!isSupabaseConfigured) {
    return EMPTY_WORKSPACE(false);
  }

  const supabase = await createServerSupabaseClient();

  const { data: memberRows } = await supabase
    .from('provider_members')
    .select('provider_id, role, is_active')
    .eq('profile_id', profileId)
    .eq('is_active', true)
    .order('created_at', { ascending: true })
    .limit(1);

  let targetProviderId = memberRows?.[0]?.provider_id ?? null;
  let membershipRole: ProviderMemberRole | null = memberRows?.[0]?.role ?? null;

  if (!targetProviderId) {
    const { data: owned } = await supabase
      .from('providers')
      .select('id')
      .eq('owner_profile_id', profileId)
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle();
    targetProviderId = owned?.id ?? null;
    if (targetProviderId) {
      membershipRole = 'owner';
    }
  }

  if (!targetProviderId) {
    return EMPTY_WORKSPACE(true);
  }

  const [
    providerRes,
    locationsRes,
    areasRes,
    servicesRes,
    rulesRes,
    exceptionsRes,
    verificationsRes,
    portfolioRes,
    membersRes,
  ] = await Promise.all([
    supabase.from('providers').select('*').eq('id', targetProviderId).maybeSingle(),
    supabase
      .from('provider_locations')
      .select('*')
      .eq('provider_id', targetProviderId)
      .order('is_primary', { ascending: false }),
    supabase
      .from('provider_service_areas')
      .select('*')
      .eq('provider_id', targetProviderId)
      .order('area', { ascending: true }),
    supabase
      .from('services')
      .select('*')
      .eq('provider_id', targetProviderId)
      .order('created_at', { ascending: false }),
    supabase
      .from('provider_availability_rules')
      .select('*')
      .eq('provider_id', targetProviderId)
      .order('day_of_week', { ascending: true }),
    supabase
      .from('provider_availability_exceptions')
      .select('*')
      .eq('provider_id', targetProviderId)
      .order('exception_date', { ascending: true }),
    supabase
      .from('provider_verifications')
      .select('*')
      .eq('provider_id', targetProviderId)
      .order('created_at', { ascending: false }),
    supabase
      .from('portfolio_media')
      .select('*')
      .eq('provider_id', targetProviderId)
      .order('sort_order', { ascending: true }),
    supabase
      .from('provider_members')
      .select('id, profile_id, role, display_title, is_active')
      .eq('provider_id', targetProviderId)
      .order('created_at', { ascending: true }),
  ]);

  const provider = providerRes.data;
  if (!provider) {
    return EMPTY_WORKSPACE(true);
  }

  const memberIds = (membersRes.data ?? []).map((m) => m.profile_id);
  const profilesMap = new Map<string, { full_name: string | null; email: string | null }>();
  if (memberIds.length > 0) {
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, full_name, email')
      .in('id', memberIds);
    for (const p of profiles ?? []) {
      profilesMap.set(p.id, { full_name: p.full_name, email: p.email });
    }
  }

  return {
    configured: true,
    provider,
    membershipRole,
    locations: locationsRes.data ?? [],
    serviceAreas: areasRes.data ?? [],
    services: servicesRes.data ?? [],
    availabilityRules: rulesRes.data ?? [],
    availabilityExceptions: exceptionsRes.data ?? [],
    verifications: verificationsRes.data ?? [],
    portfolio: portfolioRes.data ?? [],
    members: (membersRes.data ?? []).map((m) => {
      const profile = profilesMap.get(m.profile_id);
      return {
        id: m.id,
        profileId: m.profile_id,
        role: m.role,
        displayTitle: m.display_title,
        isActive: m.is_active,
        fullName: profile?.full_name ?? null,
        email: profile?.email ?? null,
      };
    }),
  };
}

export async function upsertProviderDraft(
  profileId: string,
  input: ProviderDraftInput,
): Promise<Provider> {
  const supabase = await requireClient();

  if (input.providerId) {
    await assertProviderManager(input.providerId, profileId);

    const { data, error } = await supabase
      .from('providers')
      .update({
        provider_type: input.providerType,
        display_name: input.displayName,
        legal_name: input.legalName ?? null,
        slug: input.slug,
        bio: input.bio ?? null,
        instant_book_enabled: input.instantBookEnabled,
        at_home_enabled: input.atHomeEnabled,
        languages: input.languages,
        amenities: input.amenities,
        cancellation_policy: input.cancellationPolicy,
        advance_notice_hours: input.advanceNoticeHours,
        booking_horizon_days: input.bookingHorizonDays,
        payout_bank_name: input.payoutBankName ?? null,
        payout_account_last4: input.payoutAccountLast4 || null,
        onboarding_step: input.onboardingStep,
        ...(input.notificationPreferences
          ? { notification_preferences: input.notificationPreferences }
          : {}),
      })
      .eq('id', input.providerId)
      .select('*')
      .single();

    if (error) {
      throw new Error(error.message);
    }
    return data;
  }

  const { data: created, error } = await supabase
    .from('providers')
    .insert({
      owner_profile_id: profileId,
      provider_type: input.providerType,
      display_name: input.displayName,
      legal_name: input.legalName ?? null,
      slug: input.slug,
      bio: input.bio ?? null,
      status: 'draft',
      instant_book_enabled: input.instantBookEnabled,
      at_home_enabled: input.atHomeEnabled,
      languages: input.languages,
      amenities: input.amenities,
      cancellation_policy: input.cancellationPolicy,
      advance_notice_hours: input.advanceNoticeHours,
      booking_horizon_days: input.bookingHorizonDays,
      payout_bank_name: input.payoutBankName ?? null,
      payout_account_last4: input.payoutAccountLast4 || null,
      onboarding_step: input.onboardingStep,
      ...(input.notificationPreferences
        ? { notification_preferences: input.notificationPreferences }
        : {}),
    })
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }

  await supabase.from('provider_members').upsert(
    {
      provider_id: created.id,
      profile_id: profileId,
      role: 'owner',
      display_title:
        input.providerType === 'business' ? 'Studio Owner' : 'Independent Pro',
      is_active: true,
    },
    { onConflict: 'provider_id,profile_id' },
  );

  return created;
}

export async function addProviderLocation(
  profileId: string,
  input: ProviderLocationInput,
): Promise<ProviderLocation> {
  await assertProviderManager(input.providerId, profileId);
  const supabase = await requireClient();

  if (input.isPrimary) {
    await supabase
      .from('provider_locations')
      .update({ is_primary: false })
      .eq('provider_id', input.providerId);
  }

  const { data, error } = await supabase
    .from('provider_locations')
    .insert({
      provider_id: input.providerId,
      name: input.name,
      address_line: input.addressLine,
      area: input.area,
      city: input.city,
      state: input.state,
      phone: input.phone ?? null,
      is_primary: input.isPrimary,
      is_active: true,
    })
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }
  return data;
}

export async function addProviderServiceArea(
  profileId: string,
  input: ProviderServiceAreaInput,
): Promise<ProviderServiceArea> {
  await assertProviderManager(input.providerId, profileId);
  const supabase = await requireClient();

  const { data, error } = await supabase
    .from('provider_service_areas')
    .insert({
      provider_id: input.providerId,
      city: input.city,
      area: input.area,
      travel_fee_kobo: nairaToKobo(input.travelFeeNgn),
      minimum_booking_kobo: nairaToKobo(input.minimumBookingNgn),
      is_active: true,
    })
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }
  return data;
}

export async function upsertProviderService(
  profileId: string,
  input: ProviderServiceInput,
): Promise<MarketplaceService> {
  await assertProviderManager(input.providerId, profileId);
  const supabase = await requireClient();

  const slug = input.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);

  const inStoreKobo =
    input.isInStore && input.inStorePriceNgn
      ? nairaToKobo(input.inStorePriceNgn)
      : null;
  const atHomeKobo =
    input.isAtHome && input.atHomePriceNgn
      ? nairaToKobo(input.atHomePriceNgn)
      : null;
  const baseNgn = input.inStorePriceNgn ?? input.atHomePriceNgn ?? 0;

  const updatePayload = {
    category_id: input.categoryId ?? null,
    name: input.name,
    slug: slug || `service-${Date.now()}`,
    description: input.description ?? null,
    category: 'package' as const,
    price: baseNgn,
    duration: input.durationMinutes,
    duration_minutes: input.durationMinutes,
    in_store_price_kobo: inStoreKobo,
    at_home_price_kobo: atHomeKobo,
    at_home_travel_fee_kobo: nairaToKobo(input.atHomeTravelFeeNgn),
    deposit_type: input.depositType,
    deposit_fixed_kobo:
      input.depositType === 'fixed' && input.depositFixedNgn
        ? nairaToKobo(input.depositFixedNgn)
        : null,
    deposit_percentage:
      input.depositType === 'percentage' && input.depositPercentage
        ? input.depositPercentage
        : null,
    booking_mode: input.bookingMode,
    is_in_store: input.isInStore,
    is_at_home: input.isAtHome,
    is_published: input.isPublished,
    is_active: true,
  };

  if (input.id) {
    const { data, error } = await supabase
      .from('services')
      .update(updatePayload)
      .eq('id', input.id)
      .eq('provider_id', input.providerId)
      .select('*')
      .single();

    if (error) {
      throw new Error(error.message);
    }
    return data;
  }

  const { data, error } = await supabase
    .from('services')
    .insert({
      ...updatePayload,
      provider_id: input.providerId,
      buffer_before_minutes: input.bufferBeforeMinutes,
      buffer_after_minutes: input.bufferAfterMinutes,
    })
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }
  return data;
}

export async function deleteProviderService(
  profileId: string,
  providerId: string,
  serviceId: string,
): Promise<void> {
  await assertProviderManager(providerId, profileId);
  const supabase = await requireClient();

  const { error } = await supabase
    .from('services')
    .delete()
    .eq('id', serviceId)
    .eq('provider_id', providerId);

  if (error) {
    throw new Error(error.message);
  }
}

export async function replaceProviderAvailabilityRules(
  profileId: string,
  providerId: string,
  rules: AvailabilityRuleInput[],
): Promise<ProviderAvailabilityRuleRow[]> {
  await assertProviderManager(providerId, profileId);
  const supabase = await requireClient();

  await supabase
    .from('provider_availability_rules')
    .delete()
    .eq('provider_id', providerId)
    .is('provider_member_id', null)
    .is('location_id', null);

  const rows = rules.map((r) => ({
    provider_id: providerId,
    day_of_week: r.dayOfWeek,
    start_time: r.startTime,
    end_time: r.endTime,
    is_available: r.isAvailable,
  }));

  const { data, error } = await supabase
    .from('provider_availability_rules')
    .insert(rows)
    .select('*')
    .order('day_of_week', { ascending: true });

  if (error) {
    throw new Error(error.message);
  }
  return data ?? [];
}

export async function addProviderAvailabilityException(
  profileId: string,
  input: AvailabilityExceptionInput,
): Promise<ProviderAvailabilityExceptionRow> {
  await assertProviderManager(input.providerId, profileId);
  const supabase = await requireClient();

  const { data, error } = await supabase
    .from('provider_availability_exceptions')
    .insert({
      provider_id: input.providerId,
      exception_date: input.exceptionDate,
      is_closed: input.isClosed,
      start_time: input.isClosed ? null : input.startTime ?? null,
      end_time: input.isClosed ? null : input.endTime ?? null,
      reason: input.reason ?? null,
    })
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }
  return data;
}

export async function createProviderVerificationRecord(
  profileId: string,
  input: VerificationSubmissionInput,
): Promise<ProviderVerificationRow> {
  await assertProviderManager(input.providerId, profileId);
  const supabase = await requireClient();

  const { data, error } = await supabase
    .from('provider_verifications')
    .insert({
      provider_id: input.providerId,
      verification_type: input.verificationType,
      status: 'pending',
      document_type: input.documentType,
      document_storage_path: input.documentStoragePath,
    })
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }
  return data;
}

export async function addProviderPortfolioMedia(
  profileId: string,
  input: PortfolioMediaInput,
): Promise<PortfolioMedia> {
  await assertProviderManager(input.providerId, profileId);
  const supabase = await requireClient();

  const { data, error } = await supabase
    .from('portfolio_media')
    .insert({
      provider_id: input.providerId,
      media_type: 'image',
      public_url: input.publicUrl,
      caption: input.caption ?? null,
      is_cover: input.isCover,
      moderation_status: 'pending',
    })
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }
  return data;
}

export async function submitProviderWorkspace(
  profileId: string,
  providerId: string,
): Promise<Provider> {
  await assertProviderManager(providerId, profileId);
  const supabase = await requireClient();

  const { data, error } = await supabase
    .from('providers')
    .update({
      status: 'submitted',
      submitted_at: new Date().toISOString(),
      onboarding_step: 6,
    })
    .eq('id', providerId)
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }
  return data;
}

export function mapWorkspaceToPublicPreview(
  workspace: ProviderWorkspace,
): DiscoveryProviderProfile | null {
  const provider = workspace.provider;
  if (!provider) return null;

  return {
    id: provider.id,
    slug: provider.slug,
    displayName: provider.display_name,
    providerType: provider.provider_type,
    bio: provider.bio,
    verificationStatus: provider.verification_status,
    ratingAvg: Number(provider.rating_avg ?? 0),
    ratingCount: provider.rating_count,
    completedBookingsCount: provider.completed_bookings_count,
    responseTimeMinutes: provider.response_time_minutes,
    instantBookEnabled: provider.instant_book_enabled,
    atHomeEnabled: provider.at_home_enabled,
    profileImageUrl: provider.profile_image_url,
    coverImageUrl: provider.cover_image_url,
    languages: provider.languages ?? ['English'],
    amenities: provider.amenities ?? [],
    locations: workspace.locations
      .filter((loc) => loc.is_active)
      .map((loc) => ({
        id: loc.id,
        name: loc.name,
        area: loc.area,
        city: loc.city,
        state: loc.state,
        isPrimary: loc.is_primary,
      })),
    serviceAreas: workspace.serviceAreas
      .filter((area) => area.is_active)
      .map((area) => ({
        id: area.id,
        city: area.city,
        area: area.area,
        travelFeeKobo: area.travel_fee_kobo,
        minimumBookingKobo: area.minimum_booking_kobo,
      })),
    portfolio: workspace.portfolio.map((media) => ({
      id: media.id,
      publicUrl: media.public_url,
      caption: media.caption,
      isCover: media.is_cover,
    })),
    services: workspace.services
      .filter((svc) => svc.is_active)
      .map((svc) => ({
        id: svc.id,
        name: svc.name,
        slug: svc.slug,
        description: svc.description,
        categoryId: svc.category_id,
        categoryName: null,
        categorySlug: null,
        durationMinutes: svc.duration_minutes ?? svc.duration,
        inStorePriceKobo: svc.in_store_price_kobo,
        atHomePriceKobo: svc.at_home_price_kobo,
        atHomeTravelFeeKobo: svc.at_home_travel_fee_kobo,
        depositType: svc.deposit_type,
        depositFixedKobo: svc.deposit_fixed_kobo,
        depositPercentage: svc.deposit_percentage,
        bookingMode: svc.booking_mode,
        isInStore: svc.is_in_store,
        isAtHome: svc.is_at_home,
      })),
  };
}
