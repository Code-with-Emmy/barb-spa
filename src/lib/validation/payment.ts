import { z } from 'zod';

export const initializePaymentSchema = z.object({
  bookingId: z.string().uuid(),
  paymentKind: z.enum(['deposit', 'full', 'balance']).default('full'),
  idempotencyKey: z.string().trim().min(8).max(120).optional(),
});

export const refundSchema = z.object({
  paymentId: z.string().uuid(),
  amountNgn: z.coerce.number().positive().max(10_000_000),
  reason: z.string().trim().min(4).max(300),
});

export const providerBankAccountSchema = z.object({
  providerId: z.string().uuid(),
  bankName: z.string().trim().min(2).max(80),
  bankCode: z.string().trim().min(3).max(12),
  accountNumber: z
    .string()
    .trim()
    .regex(/^\d{10}$/, 'Nigerian NUBAN account number must be 10 digits'),
  accountName: z.string().trim().min(2).max(120),
});

export const createPayoutSchema = z.object({
  providerId: z.string().uuid(),
  bankAccountId: z.string().uuid(),
  amountNgn: z.coerce.number().positive().max(50_000_000),
  notes: z.string().trim().max(300).optional().nullable(),
});
