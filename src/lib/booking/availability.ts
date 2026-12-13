export type AvailabilityRuleInput = {
  dayOfWeek: number; // 0 = Sun ... 6 = Sat
  startTime: string; // HH:MM or HH:MM:SS
  endTime: string;
  isAvailable: boolean;
};

export type AvailabilityExceptionInput = {
  exceptionDate: string; // YYYY-MM-DD
  isClosed: boolean;
  startTime: string | null;
  endTime: string | null;
};

export type BlockingInterval = {
  startsAt: string; // ISO UTC
  endsAt: string;   // ISO UTC
};

export type GeneratedSlot = {
  startsAt: string;   // ISO UTC
  endsAt: string;     // ISO UTC
  labelLagos: string; // e.g. "09:00 AM"
};

function parseTimeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map((n) => Number.parseInt(n, 10));
  return h * 60 + m;
}

function lagosDateTimeToUtc(dateStr: string, minutesFromMidnight: number): Date {
  const hours = Math.floor(minutesFromMidnight / 60);
  const mins = minutesFromMidnight % 60;
  const hh = String(hours).padStart(2, '0');
  const mm = String(mins).padStart(2, '0');
  // Africa/Lagos is permanently UTC+01:00
  return new Date(`${dateStr}T${hh}:${mm}:00+01:00`);
}

export function formatLagosTime(isoDate: string): string {
  return new Intl.DateTimeFormat('en-NG', {
    timeZone: 'Africa/Lagos',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(isoDate));
}

export function formatLagosDateTime(isoDate: string): string {
  return new Intl.DateTimeFormat('en-NG', {
    timeZone: 'Africa/Lagos',
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(isoDate));
}

export function generateAvailableSlotsForDate(input: {
  targetDate: string; // YYYY-MM-DD in Africa/Lagos
  serviceDurationMinutes: number;
  bufferBeforeMinutes?: number;
  bufferAfterMinutes?: number;
  slotIntervalMinutes?: number;
  advanceNoticeHours?: number;
  bookingHorizonDays?: number;
  rules: AvailabilityRuleInput[];
  exceptions: AvailabilityExceptionInput[];
  blockingIntervals: BlockingInterval[];
  now?: Date;
}): GeneratedSlot[] {
  const now = input.now ?? new Date();
  const bufferBefore = input.bufferBeforeMinutes ?? 0;
  const bufferAfter = input.bufferAfterMinutes ?? 0;
  const stepMinutes = input.slotIntervalMinutes ?? 30;
  const advanceNoticeMs = (input.advanceNoticeHours ?? 2) * 3_600_000;
  const horizonDays = input.bookingHorizonDays ?? 30;

  const targetDayStart = lagosDateTimeToUtc(input.targetDate, 0);
  const maxHorizonMs = now.getTime() + horizonDays * 86_400_000;
  if (targetDayStart.getTime() > maxHorizonMs) {
    return [];
  }

  // Day of week in Africa/Lagos (0=Sun..6=Sat)
  const dayOfWeek = new Date(`${input.targetDate}T12:00:00+01:00`).getUTCDay();

  const exception = input.exceptions.find(
    (ex) => ex.exceptionDate === input.targetDate,
  );

  let windowStartMin: number;
  let windowEndMin: number;

  if (exception) {
    if (exception.isClosed || !exception.startTime || !exception.endTime) {
      return [];
    }
    windowStartMin = parseTimeToMinutes(exception.startTime);
    windowEndMin = parseTimeToMinutes(exception.endTime);
  } else {
    const rule = input.rules.find((r) => r.dayOfWeek === dayOfWeek);
    if (!rule || !rule.isAvailable) {
      return [];
    }
    windowStartMin = parseTimeToMinutes(rule.startTime);
    windowEndMin = parseTimeToMinutes(rule.endTime);
  }

  const minAllowedStartMs = now.getTime() + advanceNoticeMs;
  const parsedBlocks = input.blockingIntervals.map((b) => ({
    startMs: new Date(b.startsAt).getTime(),
    endMs: new Date(b.endsAt).getTime(),
  }));

  const slots: GeneratedSlot[] = [];

  for (
    let startMin = windowStartMin;
    startMin + input.serviceDurationMinutes <= windowEndMin;
    startMin += stepMinutes
  ) {
    const slotStart = lagosDateTimeToUtc(input.targetDate, startMin);
    const slotEnd = lagosDateTimeToUtc(
      input.targetDate,
      startMin + input.serviceDurationMinutes,
    );

    if (slotStart.getTime() < minAllowedStartMs) {
      continue;
    }

    const effectiveStartMs = slotStart.getTime() - bufferBefore * 60_000;
    const effectiveEndMs = slotEnd.getTime() + bufferAfter * 60_000;

    const overlaps = parsedBlocks.some(
      (block) => block.startMs < effectiveEndMs && block.endMs > effectiveStartMs,
    );

    if (!overlaps) {
      const startsAt = slotStart.toISOString();
      slots.push({
        startsAt,
        endsAt: slotEnd.toISOString(),
        labelLagos: formatLagosTime(startsAt),
      });
    }
  }

  return slots;
}
