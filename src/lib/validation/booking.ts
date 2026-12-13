import { z } from 'zod';

export const availabilityQuerySchema = z.object({
  providerId: z.string().uuid(),
  serviceId: z.string().uuid(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
});

export const createBookingSchema = z
  .object({
    providerId: z.string().uuid(),
    serviceId: z.string().uuid(),
    serviceMode: z.enum(['in_store', 'at_home']),
    startsAt: z.string().datetime({ offset: true }),
    endsAt: z.string().datetime({ offset: true }),
    locationId: z.string().uuid().optional().nullable(),
    customerAddressId: z.string().uuid().optional().nullable(),
    serviceAreaId: z.string().uuid().optional().nullable(),
    providerMemberId: z.string().uuid().optional().nullable(),
    idempotencyKey: z.string().trim().min(8).max(120).optional().nullable(),
    customerNotes: z.string().trim().max(500).optional().nullable(),
  })
  .refine((v) => new Date(v.endsAt).getTime() > new Date(v.startsAt).getTime(), {
    message: 'Booking end time must be after start time',
    path: ['endsAt'],
  });

export const providerBookingActionSchema = z
  .object({
    action: z.enum(['accept', 'decline', 'propose_time', 'complete', 'no_show', 'cancel']),
    reason: z.string().trim().max(300).optional().nullable(),
    proposedStartsAt: z.string().datetime({ offset: true }).optional().nullable(),
    proposedEndsAt: z.string().datetime({ offset: true }).optional().nullable(),
  })
  .refine(
    (v) =>
      v.action !== 'propose_time' ||
      (Boolean(v.proposedStartsAt) &&
        Boolean(v.proposedEndsAt) &&
        new Date(v.proposedEndsAt as string).getTime() >
          new Date(v.proposedStartsAt as string).getTime()),
    {
      message: 'Proposing a new time requires valid start and end timestamps',
      path: ['proposedStartsAt'],
    },
  );

export const customerBookingActionSchema = z.object({
  action: z.enum(['accept_proposed_time', 'cancel']),
  reason: z.string().trim().max(300).optional().nullable(),
});

export const rescheduleBookingSchema = z
  .object({
    startsAt: z.string().datetime({ offset: true }),
    endsAt: z.string().datetime({ offset: true }),
    reason: z.string().trim().max(300).optional().nullable(),
  })
  .refine((v) => new Date(v.endsAt).getTime() > new Date(v.startsAt).getTime(), {
    message: 'New end time must be after start time',
    path: ['endsAt'],
  });
