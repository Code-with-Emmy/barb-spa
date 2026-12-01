import { z } from 'zod';

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3)
  .max(254)
  .email('Enter a valid email address');

/**
 * Supabase's minimum is configurable; Barb Spa enforces at least 8 characters.
 * bcrypt truncates at 72 bytes, matching Supabase Auth's limit.
 */
export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password must be 72 characters or fewer');

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(72),
  next: z.string().optional(),
});

export const signupSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  fullName: z
    .string()
    .trim()
    .min(2, 'Enter your name')
    .max(120, 'Name is too long'),
  accountIntent: z.enum(['customer', 'provider']).optional(),
  providerKind: z.enum(['barber', 'spa', 'both']).optional(),
});

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export const resetPasswordSchema = z.object({
  password: passwordSchema,
});

export type LoginInput = z.infer<typeof loginSchema>;
export type SignupInput = z.infer<typeof signupSchema>;
