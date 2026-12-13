import { z } from 'zod';

export const adminVerificationDecisionSchema = z.object({
  decision: z.enum(['approved', 'rejected']),
  reason: z.string().trim().max(300).optional().nullable(),
});

export const adminProviderDecisionSchema = z.object({
  decision: z.enum(['approved', 'changes_requested', 'rejected', 'suspended']),
  reason: z.string().trim().max(300).optional().nullable(),
});

export const adminAccountStatusSchema = z.object({
  status: z.enum(['active', 'suspended']),
  reason: z.string().trim().min(4, 'Reason is required for account status changes').max(300),
});

export const adminPortfolioModerationSchema = z.object({
  status: z.enum(['approved', 'rejected']),
  reason: z.string().trim().max(300).optional().nullable(),
});

export const adminCommissionRuleSchema = z.object({
  name: z.string().trim().min(3).max(80),
  commissionBps: z.coerce.number().int().min(0).max(5000),
  fixedFeeNgn: z.coerce.number().int().min(0).max(10_000).default(0),
  reason: z.string().trim().min(4, 'Audit reason is required').max(300),
});

export const adminDisputeResolutionSchema = z.object({
  status: z.enum([
    'under_review',
    'resolved_customer_refund',
    'resolved_provider_favour',
    'closed',
  ]),
  resolutionNotes: z.string().trim().min(4, 'Resolution notes are required').max(500),
});

export const adminPayoutSchema = z.object({
  providerId: z.string().uuid(),
  bankAccountId: z.string().uuid().optional().nullable(),
  amountNgn: z.coerce.number().positive().max(50_000_000),
  notes: z.string().trim().max(300).optional().nullable(),
});
