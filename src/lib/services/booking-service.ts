import 'server-only';

import {
  createBookingViaRpc,
  customerRespondToBookingViaRpc,
  expireStaleBookingHoldsJob,
  getAvailableSlotsForService,
  getBookingDetailForActor,
  listBookingsForCustomer,
  listBookingsForProvider,
  providerRespondToBookingViaRpc,
} from '@/lib/repositories/booking-repository';

export async function rescheduleBookingSafely(input: {
  originalBookingId: string;
  startsAt: string;
  endsAt: string;
  reason?: string | null;
}) {
  const detail = await getBookingDetailForActor(input.originalBookingId);
  if (!detail) {
    throw new Error('Original booking not found.');
  }

  const orig = detail.booking;
  if (
    !['held', 'requested', 'approved_pending_payment', 'confirmed'].includes(
      orig.status,
    )
  ) {
    throw new Error('Booking cannot be rescheduled in its current status.');
  }

  // Create the new booking slot first; if it conflicts (SLOT_UNAVAILABLE),
  // the original booking remains completely intact.
  const replacement = await createBookingViaRpc({
    providerId: orig.provider_id,
    serviceId: orig.service_id,
    serviceMode: orig.service_mode,
    startsAt: input.startsAt,
    endsAt: input.endsAt,
    locationId: orig.location_id,
    customerAddressId: orig.customer_address_id,
    serviceAreaId: orig.service_area_id,
    providerMemberId: orig.provider_member_id,
    customerNotes: orig.customer_notes,
    rescheduledFromBookingId: orig.id,
  });

  // Cancel the original booking only after the replacement slot is secured
  await customerRespondToBookingViaRpc({
    bookingId: orig.id,
    action: 'cancel',
    reason: input.reason || `Rescheduled to ${replacement.booking_reference}`,
  });

  return replacement;
}

export {
  getAvailableSlotsForService,
  createBookingViaRpc,
  providerRespondToBookingViaRpc,
  customerRespondToBookingViaRpc,
  getBookingDetailForActor,
  listBookingsForCustomer,
  listBookingsForProvider,
  expireStaleBookingHoldsJob,
};
