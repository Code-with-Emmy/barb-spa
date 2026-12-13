// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  assertValidBookingTransition,
  BOOKING_STATUS_LABELS,
  canTransitionBookingStatus,
  computeCancellationAssessment,
  isConfirmedBookingStatus,
} from '@/lib/booking/state-machine';

describe('Phase 5 Booking State Machine & Policy Rules', () => {
  it('never labels pending/held/requested bookings as confirmed', () => {
    expect(isConfirmedBookingStatus('held')).toBe(false);
    expect(isConfirmedBookingStatus('requested')).toBe(false);
    expect(isConfirmedBookingStatus('approved_pending_payment')).toBe(false);
    expect(isConfirmedBookingStatus('proposed_new_time')).toBe(false);
    expect(isConfirmedBookingStatus('confirmed')).toBe(true);

    expect(BOOKING_STATUS_LABELS.held).not.toMatch(/confirmed/i);
    expect(BOOKING_STATUS_LABELS.requested).not.toMatch(/confirmed/i);
    expect(BOOKING_STATUS_LABELS.approved_pending_payment).not.toMatch(/confirmed/i);
  });

  it('validates allowed and disallowed state transitions', () => {
    expect(canTransitionBookingStatus('requested', 'approved_pending_payment')).toBe(true);
    expect(canTransitionBookingStatus('requested', 'proposed_new_time')).toBe(true);
    expect(canTransitionBookingStatus('proposed_new_time', 'approved_pending_payment')).toBe(true);
    expect(canTransitionBookingStatus('completed', 'cancelled_by_customer')).toBe(false);
    expect(canTransitionBookingStatus('expired', 'confirmed')).toBe(false);

    expect(() =>
      assertValidBookingTransition('declined', 'confirmed'),
    ).toThrow(/Invalid booking transition/i);
  });

  it('computes snapshotted cancellation windows accurately', () => {
    const startsAtIso = '2026-12-20T14:00:00+01:00';

    const freeCancel = computeCancellationAssessment({
      policy: 'moderate_48h',
      startsAtIso,
      now: new Date('2026-12-18T10:00:00+01:00'),
      totalKobo: 2000000,
      depositPaidKobo: 500000,
    });
    expect(freeCancel.withinFreeWindow).toBe(true);
    expect(freeCancel.refundableKobo).toBe(500000);
    expect(freeCancel.forfeitedKobo).toBe(0);

    const lateCancel = computeCancellationAssessment({
      policy: 'moderate_48h',
      startsAtIso,
      now: new Date('2026-12-19T10:00:00+01:00'),
      totalKobo: 2000000,
      depositPaidKobo: 500000,
    });
    expect(lateCancel.withinFreeWindow).toBe(false);
    expect(lateCancel.refundableKobo).toBe(0);
    expect(lateCancel.forfeitedKobo).toBe(500000);
  });
});
