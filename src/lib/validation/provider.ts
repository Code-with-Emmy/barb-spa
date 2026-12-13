import { z } from 'zod';

export const providerDraftSchema = z.object({
  providerId: z.string().uuid().optional(),
  providerType: z.enum(['independent', 'business']),
  displayName: z.string().trim().min(2, 'Display name must be at least 2 characters').max(80),
  legalName: z.string().trim().max(120).optional().nullable(),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, 'Profile URL slug must be at least 3 characters')
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug can only contain lowercase letters, numbers, and hyphens'),
  bio: z.string().trim().max(600).optional().nullable(),
  instantBookEnabled: z.boolean().default(true),
  atHomeEnabled: z.boolean().default(false),
  languages: z.array(z.string().trim().min(2).max(40)).max(8).default(['English']),
  amenities: z.array(z.string().trim().min(2).max(60)).max(15).default([]),
  cancellationPolicy: z
    .enum(['flexible_24h', 'moderate_48h', 'strict_72h'])
    .default('flexible_24h'),
  advanceNoticeHours: z.coerce.number().int().min(0).max(168).default(2),
  bookingHorizonDays: z.coerce.number().int().min(1).max(180).default(30),
  payoutBankName: z.string().trim().max(80).optional().nullable(),
  payoutAccountLast4: z
    .string()
    .trim()
    .regex(/^\d{4}$/, 'Account last 4 digits must be 4 numbers')
    .optional()
    .nullable()
    .or(z.literal('')),
  onboardingStep: z.coerce.number().int().min(1).max(6).default(1),
  notificationPreferences: z
    .object({
      email: z.boolean().default(true),
      sms: z.boolean().default(false),
      whatsapp: z.boolean().default(true),
    })
    .optional(),
});

export const providerLocationSchema = z.object({
  providerId: z.string().uuid(),
  name: z.string().trim().min(2).max(80),
  addressLine: z.string().trim().min(4).max(180),
  area: z.string().trim().min(2).max(80),
  city: z.string().trim().min(2).max(60).default('Lagos'),
  state: z.string().trim().min(2).max(60).default('Lagos'),
  phone: z.string().trim().max(24).optional().nullable(),
  isPrimary: z.boolean().default(true),
});

export const providerServiceAreaSchema = z.object({
  providerId: z.string().uuid(),
  city: z.string().trim().min(2).max(60).default('Lagos'),
  area: z.string().trim().min(2).max(80),
  travelFeeNgn: z.coerce.number().int().min(0).max(200_000).default(0),
  minimumBookingNgn: z.coerce.number().int().min(0).max(500_000).default(0),
});

export const providerServiceSchema = z
  .object({
    id: z.string().uuid().optional(),
    providerId: z.string().uuid(),
    categoryId: z.string().uuid().optional().nullable(),
    name: z.string().trim().min(2, 'Service name is required').max(100),
    description: z.string().trim().max(400).optional().nullable(),
    durationMinutes: z.coerce.number().int().min(10).max(480),
    bufferBeforeMinutes: z.coerce.number().int().min(0).max(120).default(0),
    bufferAfterMinutes: z.coerce.number().int().min(0).max(120).default(0),
    isInStore: z.boolean().default(true),
    isAtHome: z.boolean().default(false),
    inStorePriceNgn: z.coerce.number().int().min(0).max(5_000_000).optional().nullable(),
    atHomePriceNgn: z.coerce.number().int().min(0).max(5_000_000).optional().nullable(),
    atHomeTravelFeeNgn: z.coerce.number().int().min(0).max(200_000).default(0),
    depositType: z.enum(['none', 'fixed', 'percentage']).default('none'),
    depositFixedNgn: z.coerce.number().int().min(0).max(5_000_000).optional().nullable(),
    depositPercentage: z.coerce.number().min(0).max(100).optional().nullable(),
    bookingMode: z.enum(['instant', 'approval']).default('instant'),
    isPublished: z.boolean().default(false),
  })
  .refine((v) => v.isInStore || v.isAtHome, {
    message: 'Select at least one service mode (in-store or at-home)',
    path: ['isInStore'],
  })
  .refine(
    (v) => !v.isInStore || (v.inStorePriceNgn !== null && v.inStorePriceNgn !== undefined && v.inStorePriceNgn > 0),
    {
      message: 'In-store price in NGN must be greater than 0 when in-store is enabled',
      path: ['inStorePriceNgn'],
    },
  )
  .refine(
    (v) => !v.isAtHome || (v.atHomePriceNgn !== null && v.atHomePriceNgn !== undefined && v.atHomePriceNgn > 0),
    {
      message: 'At-home price in NGN must be greater than 0 when at-home is enabled',
      path: ['atHomePriceNgn'],
    },
  )
  .refine(
    (v) => v.depositType !== 'percentage' || (v.depositPercentage !== null && v.depositPercentage !== undefined && v.depositPercentage > 0 && v.depositPercentage <= 100),
    {
      message: 'Deposit percentage must be between 1 and 100',
      path: ['depositPercentage'],
    },
  )
  .refine(
    (v) => v.depositType !== 'fixed' || (v.depositFixedNgn !== null && v.depositFixedNgn !== undefined && v.depositFixedNgn > 0),
    {
      message: 'Fixed deposit amount in NGN must be greater than 0',
      path: ['depositFixedNgn'],
    },
  );

const timeRegex = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;

export const availabilityRuleSchema = z
  .object({
    dayOfWeek: z.coerce.number().int().min(0).max(6),
    startTime: z.string().regex(timeRegex, 'Start time must be HH:MM'),
    endTime: z.string().regex(timeRegex, 'End time must be HH:MM'),
    isAvailable: z.boolean(),
  })
  .refine((v) => !v.isAvailable || v.endTime > v.startTime, {
    message: 'End time must be after start time',
    path: ['endTime'],
  });

export const availabilityRulesPayloadSchema = z.object({
  providerId: z.string().uuid(),
  rules: z.array(availabilityRuleSchema).min(1).max(7),
});

export const availabilityExceptionSchema = z
  .object({
    providerId: z.string().uuid(),
    exceptionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
    isClosed: z.boolean().default(true),
    startTime: z.string().regex(timeRegex).optional().nullable(),
    endTime: z.string().regex(timeRegex).optional().nullable(),
    reason: z.string().trim().max(160).optional().nullable(),
  })
  .refine(
    (v) =>
      v.isClosed ||
      (Boolean(v.startTime) && Boolean(v.endTime) && (v.endTime ?? '') > (v.startTime ?? '')),
    {
      message: 'Custom open hours require valid start and end times',
      path: ['endTime'],
    },
  );

export const verificationSubmissionSchema = z.object({
  providerId: z.string().uuid(),
  verificationType: z.enum(['identity', 'business', 'address', 'payout']),
  documentType: z.string().trim().min(2).max(60),
  documentStoragePath: z
    .string()
    .trim()
    .min(5)
    .max(240)
    .refine(
      (p) => !p.includes('..') && !p.startsWith('/') && /^[a-zA-Z0-9/_\-.]+$/.test(p),
      'Invalid storage path',
    ),
});

export const ALLOWED_PORTFOLIO_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const ALLOWED_VERIFICATION_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
] as const;

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export function validateUploadMetadata(input: {
  filename: string;
  mimeType: string;
  sizeBytes: number;
  kind: 'portfolio' | 'verification';
}): { ok: true; safeFilename: string } | { ok: false; error: string } {
  const trimmed = input.filename.trim();
  if (!trimmed || trimmed.includes('..') || trimmed.includes('/') || trimmed.includes('\\')) {
    return { ok: false, error: 'Invalid or unsafe filename.' };
  }

  const allowedTypes: readonly string[] =
    input.kind === 'portfolio'
      ? ALLOWED_PORTFOLIO_MIME_TYPES
      : ALLOWED_VERIFICATION_MIME_TYPES;

  if (!allowedTypes.includes(input.mimeType)) {
    return {
      ok: false,
      error: `Unsupported file type. Allowed: ${allowedTypes.join(', ')}.`,
    };
  }

  if (!Number.isFinite(input.sizeBytes) || input.sizeBytes <= 0 || input.sizeBytes > MAX_UPLOAD_BYTES) {
    return {
      ok: false,
      error: 'File size must be between 1 byte and 5 MB.',
    };
  }

  const safeFilename = trimmed.replace(/[^a-zA-Z0-9._-]/g, '-').toLowerCase();
  return { ok: true, safeFilename };
}

export const portfolioMediaSchema = z.object({
  providerId: z.string().uuid(),
  publicUrl: z
    .string()
    .trim()
    .url('Portfolio image URL must be valid')
    .refine((url) => url.startsWith('https://'), 'Portfolio image URL must use HTTPS'),
  caption: z.string().trim().max(160).optional().nullable(),
  isCover: z.boolean().default(false),
});

export const staffInviteSchema = z.object({
  providerId: z.string().uuid(),
  email: z.string().trim().email('Valid email address is required'),
  role: z.enum(['manager', 'staff']).default('staff'),
  displayTitle: z.string().trim().min(2).max(60),
});

export type ProviderDraftInput = z.infer<typeof providerDraftSchema>;
export type ProviderLocationInput = z.infer<typeof providerLocationSchema>;
export type ProviderServiceAreaInput = z.infer<typeof providerServiceAreaSchema>;
export type ProviderServiceInput = z.infer<typeof providerServiceSchema>;
export type AvailabilityRuleInput = z.infer<typeof availabilityRuleSchema>;
export type AvailabilityExceptionInput = z.infer<typeof availabilityExceptionSchema>;
export type VerificationSubmissionInput = z.infer<typeof verificationSubmissionSchema>;
export type PortfolioMediaInput = z.infer<typeof portfolioMediaSchema>;
export type StaffInviteInput = z.infer<typeof staffInviteSchema>;
