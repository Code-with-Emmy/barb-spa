import { z } from 'zod';

export const submitReviewSchema = z.object({
  bookingId: z.string().uuid(),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(800).optional().nullable(),
});

export const providerReplySchema = z.object({
  reply: z.string().trim().min(2).max(600),
});

export const toggleFavouriteSchema = z.object({
  providerId: z.string().uuid(),
});

export const customerAddressSchema = z.object({
  label: z.string().trim().min(2).max(40),
  addressLine: z.string().trim().min(4).max(200),
  area: z.string().trim().min(2).max(80),
  city: z.string().trim().min(2).max(60).default('Lagos'),
  state: z.string().trim().min(2).max(60).default('Lagos'),
  isDefault: z.boolean().default(false),
});

export const notificationPreferencesSchema = z.object({
  marketingOptIn: z.boolean(),
  smsOptIn: z.boolean(),
  whatsappOptIn: z.boolean(),
  reminderHoursBefore: z.coerce.number().int().min(1).max(72).default(24),
});

export const openDisputeSchema = z.object({
  bookingId: z.string().uuid(),
  reasonCategory: z.enum([
    'no_show',
    'service_quality',
    'payment_issue',
    'safety',
    'other',
  ]),
  description: z.string().trim().min(10).max(1000),
});

export const dataRequestSchema = z.object({
  kind: z.enum(['export', 'deletion']),
});
