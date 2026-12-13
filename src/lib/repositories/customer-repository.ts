import 'server-only';

import { createServerSupabaseClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import type { Database } from '@/types/database';

export type CustomerAccountBundle = {
  configured: boolean;
  profile: Database['public']['Tables']['profiles']['Row'] | null;
  customerProfile: Database['public']['Tables']['customer_profiles']['Row'] | null;
  addresses: Database['public']['Tables']['customer_addresses']['Row'][];
  bookings: {
    booking: Database['public']['Tables']['bookings']['Row'];
    providerName: string;
    providerSlug: string;
    serviceName: string;
    hasReview: boolean;
  }[];
  payments: Database['public']['Tables']['payments']['Row'][];
  favourites: {
    id: string;
    providerId: string;
    displayName: string;
    slug: string;
  }[];
  notifications: Database['public']['Tables']['booking_notifications']['Row'][];
};

export async function getCustomerAccountBundle(
  customerId: string,
): Promise<CustomerAccountBundle> {
  if (!isSupabaseConfigured) {
    return {
      configured: false,
      profile: null,
      customerProfile: null,
      addresses: [],
      bookings: [],
      payments: [],
      favourites: [],
      notifications: [],
    };
  }

  const supabase = await createServerSupabaseClient();

  const [
    profileRes,
    customerProfileRes,
    addressesRes,
    bookingsRes,
    paymentsRes,
    favouritesRes,
    reviewsRes,
    notificationsRes,
  ] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', customerId).maybeSingle(),
    supabase
      .from('customer_profiles')
      .select('*')
      .eq('profile_id', customerId)
      .maybeSingle(),
    supabase
      .from('customer_addresses')
      .select('*')
      .eq('customer_id', customerId)
      .order('is_default', { ascending: false }),
    supabase
      .from('bookings')
      .select('*')
      .eq('customer_id', customerId)
      .order('created_at', { ascending: false })
      .limit(50),
    supabase
      .from('payments')
      .select('*')
      .eq('customer_id', customerId)
      .order('created_at', { ascending: false })
      .limit(50),
    supabase
      .from('favourites')
      .select('id, provider_id')
      .eq('customer_id', customerId)
      .order('created_at', { ascending: false }),
    supabase
      .from('reviews')
      .select('booking_id')
      .eq('customer_id', customerId),
    supabase
      .from('booking_notifications')
      .select('*')
      .eq('recipient_profile_id', customerId)
      .order('created_at', { ascending: false })
      .limit(30),
  ]);

  const rawBookings = bookingsRes.data ?? [];
  const rawFavs = favouritesRes.data ?? [];
  const reviewedBookingIds = new Set(
    (reviewsRes.data ?? []).map((r) => r.booking_id),
  );

  const providerIds = Array.from(
    new Set([
      ...rawBookings.map((b) => b.provider_id),
      ...rawFavs.map((f) => f.provider_id),
    ]),
  );
  const serviceIds = Array.from(new Set(rawBookings.map((b) => b.service_id)));

  const providerMap = new Map<string, { display_name: string; slug: string }>();
  if (providerIds.length > 0) {
    const { data: providers } = await supabase
      .from('providers')
      .select('id, display_name, slug')
      .in('id', providerIds);
    for (const p of providers ?? []) {
      providerMap.set(p.id, { display_name: p.display_name, slug: p.slug });
    }
  }

  const serviceMap = new Map<string, string>();
  if (serviceIds.length > 0) {
    const { data: services } = await supabase
      .from('services')
      .select('id, name')
      .in('id', serviceIds);
    for (const s of services ?? []) {
      serviceMap.set(s.id, s.name);
    }
  }

  return {
    configured: true,
    profile: profileRes.data ?? null,
    customerProfile: customerProfileRes.data ?? null,
    addresses: addressesRes.data ?? [],
    bookings: rawBookings.map((b) => {
      const prov = providerMap.get(b.provider_id);
      return {
        booking: b,
        providerName: prov?.display_name ?? 'Provider',
        providerSlug: prov?.slug ?? '',
        serviceName: serviceMap.get(b.service_id) ?? 'Service',
        hasReview: reviewedBookingIds.has(b.id),
      };
    }),
    payments: paymentsRes.data ?? [],
    favourites: rawFavs.map((f) => {
      const prov = providerMap.get(f.provider_id);
      return {
        id: f.id,
        providerId: f.provider_id,
        displayName: prov?.display_name ?? 'Provider',
        slug: prov?.slug ?? '',
      };
    }),
    notifications: notificationsRes.data ?? [],
  };
}

export async function submitVerifiedReview(input: {
  bookingId: string;
  rating: number;
  comment?: string | null;
}) {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.rpc('submit_verified_review', {
    p_booking_id: input.bookingId,
    p_rating: input.rating,
    p_comment: input.comment ?? null,
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function replyToReview(input: { reviewId: string; reply: string }) {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.rpc('provider_reply_to_review', {
    p_review_id: input.reviewId,
    p_reply: input.reply,
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function toggleFavouriteProvider(
  customerId: string,
  providerId: string,
): Promise<{ saved: boolean }> {
  const supabase = await createServerSupabaseClient();
  const { data: existing } = await supabase
    .from('favourites')
    .select('id')
    .eq('customer_id', customerId)
    .eq('provider_id', providerId)
    .maybeSingle();

  if (existing) {
    await supabase.from('favourites').delete().eq('id', existing.id);
    return { saved: false };
  }

  const { error } = await supabase.from('favourites').insert({
    customer_id: customerId,
    provider_id: providerId,
  });
  if (error) throw new Error(error.message);
  return { saved: true };
}

export async function addCustomerAddress(
  customerId: string,
  input: {
    label: string;
    addressLine: string;
    area: string;
    city: string;
    state: string;
    isDefault: boolean;
  },
) {
  const supabase = await createServerSupabaseClient();
  if (input.isDefault) {
    await supabase
      .from('customer_addresses')
      .update({ is_default: false })
      .eq('customer_id', customerId);
  }

  const { data, error } = await supabase
    .from('customer_addresses')
    .insert({
      customer_id: customerId,
      label: input.label,
      address_line: input.addressLine,
      area: input.area,
      city: input.city,
      state: input.state,
      country: 'NG',
      is_default: input.isDefault,
    })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function updateNotificationPreferences(
  customerId: string,
  input: {
    marketingOptIn: boolean;
    smsOptIn: boolean;
    whatsappOptIn: boolean;
    reminderHoursBefore: number;
  },
) {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from('customer_profiles')
    .update({
      marketing_opt_in: input.marketingOptIn,
      sms_opt_in: input.smsOptIn,
      whatsapp_opt_in: input.whatsappOptIn,
      reminder_hours_before: input.reminderHoursBefore,
    })
    .eq('profile_id', customerId)
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function requestCustomerDataAction(
  customerId: string,
  kind: 'export' | 'deletion',
) {
  const supabase = await createServerSupabaseClient();
  const now = new Date().toISOString();
  const patch =
    kind === 'export'
      ? { data_export_requested_at: now }
      : { deletion_requested_at: now };

  const { data, error } = await supabase
    .from('customer_profiles')
    .update(patch)
    .eq('profile_id', customerId)
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function openBookingDispute(
  customerId: string,
  input: {
    bookingId: string;
    reasonCategory: string;
    description: string;
  },
) {
  const supabase = await createServerSupabaseClient();
  const { data: booking } = await supabase
    .from('bookings')
    .select('id, provider_id, customer_id')
    .eq('id', input.bookingId)
    .maybeSingle();

  if (!booking) {
    throw new Error('Booking not found.');
  }

  const { data, error } = await supabase
    .from('disputes')
    .insert({
      booking_id: booking.id,
      opened_by: customerId,
      against_provider_id: booking.provider_id,
      reason_category: input.reasonCategory,
      description: input.description,
    })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function markNotificationsRead(customerId: string) {
  const supabase = await createServerSupabaseClient();
  await supabase
    .from('booking_notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('recipient_profile_id', customerId)
    .is('read_at', null);
}
