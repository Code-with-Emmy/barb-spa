// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  formatLagosTime,
  generateAvailableSlotsForDate,
} from '@/lib/booking/availability';

describe('Phase 5 Availability Engine (Africa/Lagos)', () => {
  const baseRules = [
    {
      dayOfWeek: 1, // Monday
      startTime: '09:00',
      endTime: '12:00',
      isAvailable: true,
    },
  ];

  it('generates slots in Africa/Lagos and respects buffers & blocking intervals', () => {
    // 2026-12-14 is a Monday. Set "now" to 2026-12-13 12:00 WAT
    const now = new Date('2026-12-13T12:00:00+01:00');
    const slots = generateAvailableSlotsForDate({
      targetDate: '2026-12-14',
      serviceDurationMinutes: 45,
      bufferBeforeMinutes: 15,
      bufferAfterMinutes: 15,
      slotIntervalMinutes: 30,
      advanceNoticeHours: 2,
      bookingHorizonDays: 30,
      rules: baseRules,
      exceptions: [],
      blockingIntervals: [
        {
          startsAt: '2026-12-14T10:00:00+01:00',
          endsAt: '2026-12-14T10:45:00+01:00',
        },
      ],
      now,
    });

    // 09:00-09:45 + 15m after = 10:00 (touching 10:00 block, does NOT overlap!)
    // 09:30-10:15 overlaps 10:00-10:45 -> excluded
    // 10:00-10:45 overlaps -> excluded
    // 10:30-11:15 overlaps -> excluded
    // 11:00-11:45 - 15m before = 10:45 (touching 10:45 block, does NOT overlap!)
    expect(slots.map((s) => s.startsAt)).toEqual([
      new Date('2026-12-14T09:00:00+01:00').toISOString(),
      new Date('2026-12-14T11:00:00+01:00').toISOString(),
    ]);
    expect(formatLagosTime(slots[0].startsAt)).toMatch(/9:00|09:00/i);
  });

  it('returns zero slots when a date has a closed exception', () => {
    const now = new Date('2026-12-13T12:00:00+01:00');
    const slots = generateAvailableSlotsForDate({
      targetDate: '2026-12-14',
      serviceDurationMinutes: 45,
      rules: baseRules,
      exceptions: [
        {
          exceptionDate: '2026-12-14',
          isClosed: true,
          startTime: null,
          endTime: null,
        },
      ],
      blockingIntervals: [],
      now,
    });

    expect(slots).toHaveLength(0);
  });

  it('enforces advance notice and booking horizon', () => {
    // Now is 08:30 WAT on Monday, advanceNotice = 2h -> earliest allowed is 10:30 WAT
    const now = new Date('2026-12-14T08:30:00+01:00');
    const slots = generateAvailableSlotsForDate({
      targetDate: '2026-12-14',
      serviceDurationMinutes: 45,
      advanceNoticeHours: 2,
      bookingHorizonDays: 30,
      rules: baseRules,
      exceptions: [],
      blockingIntervals: [],
      now,
    });

    expect(slots.map((s) => s.startsAt)).toEqual([
      new Date('2026-12-14T10:30:00+01:00').toISOString(),
      new Date('2026-12-14T11:00:00+01:00').toISOString(),
    ]);
  });
});
