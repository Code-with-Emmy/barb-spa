import 'server-only';

import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import {
  generateAvailableSlotsForDate,
  type GeneratedSlot,
} from '@/lib/booking/availability';
import type { Database } from '@/types/database';

export type BookingRow = Database['public']['Tables']['bookings']['Row'];
export type BookingHistoryRow =
  Database['public']['Tables']['booking_status_history']['Row'];

export type BookingDetailBundle = {
  booking: BookingRow;
  providerName: string;
  providerSlug: string;
  serviceName: string;
  history: BookingHistoryRow[];
};

export async function getAvailableSlotsForService(input: {
  providerId: string;
  serviceId: string;
  date: string;
}): Promise<{ configured: boolean; slots: GeneratedSlot[]; timezone: 'Africa/Lagos' }> {
  if (!isSupabaseConfigured) {
    return { configured: false, slots: [], timezone: 'Africa/Lagos' };
  }

  const supabase = await createServerSupabaseClient();

  const [providerRes, serviceRes, rulesRes, exceptionsRes, holdsRes] =
    await Promise.all([
      supabase
        .from('providers')
        .select('id, advance_notice_hours, booking_horizon_days')
        .eq('id', input.providerId)
        .eq('status', 'approved')
        .not('published_at', 'is', null)
        .maybeSingle(),
      supabase
        .from('services')
        .select('id, duration, duration_minutes, buffer_before_minutes, buffer_after_minutes')
        .eq('id', input.serviceId)
        .eq('provider_id', input.providerId)
        .eq('is_active', true)
        .eq('is_published', true)
        .maybeSingle(),
      supabase
        .from('provider_availability_rules')
        .select('day_of_week, start_time, end_time, is_available')
        .eq('provider_id', input.providerId),
      supabase
        .from('provider_availability_exceptions')
        .select('exception_date, is_closed, start_time, end_time')
        .eq('provider_id', input.providerId)
        .eq('exception_date', input.date),
      supabase
        .from('slot_holds')
        .select('starts_at, ends_at')
        .eq('provider_id', input.providerId)
        .is('released_at', null)
        .gt('expires_at', new Date().toISOString()),
    ]);

  if (!providerRes.data || !serviceRes.data) {
    return { configured: true, slots: [], timezone: 'Africa/Lagos' };
  }

  const slots = generateAvailableSlotsForDate({
    targetDate: input.date,
    serviceDurationMinutes:
      serviceRes.data.duration_minutes ?? serviceRes.data.duration,
    bufferBeforeMinutes: serviceRes.data.buffer_before_minutes,
    bufferAfterMinutes: serviceRes.data.buffer_after_minutes,
    advanceNoticeHours: providerRes.data.advance_notice_hours,
    bookingHorizonDays: providerRes.data.booking_horizon_days,
    rules: (rulesRes.data ?? []).map((r) => ({
      dayOfWeek: r.day_of_week,
      startTime: r.start_time,
      endTime: r.end_time,
      isAvailable: r.is_available,
    })),
    exceptions: (exceptionsRes.data ?? []).map((e) => ({
      exceptionDate: e.exception_date,
      isClosed: e.is_closed,
      startTime: e.start_time,
      endTime: e.end_time,
    })),
    blockingIntervals: (holdsRes.data ?? []).map((h) => ({
      startsAt: h.starts_at,
      endsAt: h.ends_at,
    })),
  });

  return { configured: true, slots, timezone: 'Africa/Lagos' };
}

export async function createBookingViaRpc(input: {
  providerId: string;
  serviceId: string;
  serviceMode: 'in_store' | 'at_home';
  startsAt: string;
  endsAt: string;
  locationId?: string | null;
  customerAddressId?: string | null;
  serviceAreaId?: string | null;
  providerMemberId?: string | null;
  idempotencyKey?: string | null;
  customerNotes?: string | null;
  rescheduledFromBookingId?: string | null;
}): Promise<BookingRow> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured in this environment.');
  }

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.rpc('create_marketplace_booking', {
    p_provider_id: input.providerId,
    p_service_id: input.serviceId,
    p_service_mode: input.serviceMode,
    p_starts_at: input.startsAt,
    p_ends_at: input.endsAt,
    p_location_id: input.locationId ?? null,
    p_customer_address_id: input.customerAddressId ?? null,
    p_service_area_id: input.serviceAreaId ?? null,
    p_provider_member_id: input.providerMemberId ?? null,
    p_idempotency_key: input.idempotencyKey ?? null,
    p_customer_notes: input.customerNotes ?? null,
    p_rescheduled_from_booking_id: input.rescheduledFromBookingId ?? null,
  });

  if (error) {
    throw new Error(error.message);
  }
  return data;
}

export async function providerRespondToBookingViaRpc(input: {
  bookingId: string;
  action: 'accept' | 'decline' | 'propose_time' | 'complete' | 'no_show' | 'cancel';
  reason?: string | null;
  proposedStartsAt?: string | null;
  proposedEndsAt?: string | null;
}): Promise<BookingRow> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured in this environment.');
  }

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.rpc('provider_respond_booking', {
    p_booking_id: input.bookingId,
    p_action: input.action,
    p_reason: input.reason ?? null,
    p_proposed_starts_at: input.proposedStartsAt ?? null,
    p_proposed_ends_at: input.proposedEndsAt ?? null,
  });

  if (error) {
    throw new Error(error.message);
  }
  return data;
}

export async function customerRespondToBookingViaRpc(input: {
  bookingId: string;
  action: 'accept_proposed_time' | 'cancel';
  reason?: string | null;
}): Promise<BookingRow> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured in this environment.');
  }

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.rpc('customer_respond_booking', {
    p_booking_id: input.bookingId,
    p_action: input.action,
    p_reason: input.reason ?? null,
  });

  if (error) {
    throw new Error(error.message);
  }
  return data;
}

export async function getBookingDetailForActor(
  bookingId: string,
): Promise<BookingDetailBundle | null> {
  if (!isSupabaseConfigured) {
    return null;
  }

  const supabase = await createServerSupabaseClient();
  const { data: booking } = await supabase
    .from('bookings')
    .select('*')
    .eq('id', bookingId)
    .maybeSingle();

  if (!booking) return null;

  const [providerRes, serviceRes, historyRes] = await Promise.all([
    supabase
      .from('providers')
      .select('display_name, slug')
      .eq('id', booking.provider_id)
      .maybeSingle(),
    supabase
      .from('services')
      .select('name')
      .eq('id', booking.service_id)
      .maybeSingle(),
    supabase
      .from('booking_status_history')
      .select('*')
      .eq('booking_id', booking.id)
      .order('created_at', { ascending: true }),
  ]);

  return {
    booking,
    providerName: providerRes.data?.display_name ?? 'Provider',
    providerSlug: providerRes.data?.slug ?? '',
    serviceName: serviceRes.data?.name ?? 'Service',
    history: historyRes.data ?? [],
  };
}

export async function listBookingsForCustomer(
  customerId: string,
): Promise<BookingRow[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from('bookings')
    .select('*')
    .eq('customer_id', customerId)
    .order('created_at', { ascending: false })
    .limit(50);
  return data ?? [];
}

export async function listBookingsForProvider(
  providerId: string,
): Promise<BookingRow[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from('bookings')
    .select('*')
    .eq('provider_id', providerId)
    .order('starts_at', { ascending: true })
    .limit(100);
  return data ?? [];
}

export async function expireStaleBookingHoldsJob(): Promise<number> {
  if (!isSupabaseConfigured) return 0;
  const admin = createAdminSupabaseClient();
  const { data, error } = await admin.rpc('expire_stale_booking_holds');
  if (error) {
    throw new Error(error.message);
  }
  return typeof data === 'number' ? data : 0;
}
