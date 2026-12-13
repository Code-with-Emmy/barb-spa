export type MarketplaceBookingStatus =
  | 'held'
  | 'requested'
  | 'approved_pending_payment'
  | 'proposed_new_time'
  | 'confirmed'
  | 'in_progress'
  | 'completed'
  | 'cancelled_by_customer'
  | 'cancelled_by_provider'
  | 'declined'
  | 'expired'
  | 'no_show';

export const BOOKING_STATUS_LABELS: Record<MarketplaceBookingStatus, string> = {
  held: 'Slot Held — Payment Pending',
  requested: 'Requested — Awaiting Provider Approval',
  approved_pending_payment: 'Approved — Payment Pending',
  proposed_new_time: 'New Time Proposed',
  confirmed: 'Confirmed',
  in_progress: 'In Progress',
  completed: 'Completed',
  cancelled_by_customer: 'Cancelled by Customer',
  cancelled_by_provider: 'Cancelled by Provider',
  declined: 'Declined by Provider',
  expired: 'Reservation Expired',
  no_show: 'No-Show',
};

const VALID_TRANSITIONS: Record<MarketplaceBookingStatus, MarketplaceBookingStatus[]> = {
  held: ['confirmed', 'cancelled_by_customer', 'cancelled_by_provider', 'expired'],
  requested: [
    'approved_pending_payment',
    'proposed_new_time',
    'declined',
    'cancelled_by_customer',
    'cancelled_by_provider',
    'expired',
  ],
  approved_pending_payment: [
    'confirmed',
    'cancelled_by_customer',
    'cancelled_by_provider',
    'expired',
  ],
  proposed_new_time: [
    'approved_pending_payment',
    'cancelled_by_customer',
    'cancelled_by_provider',
    'expired',
  ],
  confirmed: [
    'in_progress',
    'completed',
    'cancelled_by_customer',
    'cancelled_by_provider',
    'no_show',
  ],
  in_progress: ['completed', 'cancelled_by_provider'],
  completed: [],
  cancelled_by_customer: [],
  cancelled_by_provider: [],
  declined: [],
  expired: [],
  no_show: [],
};

export function canTransitionBookingStatus(
  from: MarketplaceBookingStatus,
  to: MarketplaceBookingStatus,
): boolean {
  return VALID_TRANSITIONS[from]?.includes(to) ?? false;
}

export function assertValidBookingTransition(
  from: MarketplaceBookingStatus,
  to: MarketplaceBookingStatus,
): void {
  if (!canTransitionBookingStatus(from, to)) {
    throw new Error(`Invalid booking transition from "${from}" to "${to}".`);
  }
}

export function isConfirmedBookingStatus(status: MarketplaceBookingStatus): boolean {
  return status === 'confirmed' || status === 'in_progress' || status === 'completed';
}

export type CancellationPolicyType = 'flexible_24h' | 'moderate_48h' | 'strict_72h';

export function getCancellationNoticeHours(policy: CancellationPolicyType): number {
  switch (policy) {
    case 'strict_72h':
      return 72;
    case 'moderate_48h':
      return 48;
    default:
      return 24;
  }
}

export function computeCancellationAssessment(input: {
  policy: CancellationPolicyType;
  startsAtIso: string;
  now?: Date;
  totalKobo: number;
  depositPaidKobo: number;
}): {
  withinFreeWindow: boolean;
  freeCancelUntilIso: string;
  refundableKobo: number;
  forfeitedKobo: number;
} {
  const startsAt = new Date(input.startsAtIso);
  const now = input.now ?? new Date();
  const noticeHours = getCancellationNoticeHours(input.policy);
  const freeUntil = new Date(startsAt.getTime() - noticeHours * 3_600_000);
  const withinFreeWindow = now.getTime() <= freeUntil.getTime();

  return {
    withinFreeWindow,
    freeCancelUntilIso: freeUntil.toISOString(),
    refundableKobo: withinFreeWindow ? input.depositPaidKobo : 0,
    forfeitedKobo: withinFreeWindow ? 0 : input.depositPaidKobo,
  };
}
