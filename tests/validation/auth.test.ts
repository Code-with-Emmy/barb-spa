// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  forgotPasswordSchema,
  loginSchema,
  passwordSchema,
  signupSchema,
} from '@/lib/validation/auth';

describe('authentication validation', () => {
  it('normalises email addresses', () => {
    const parsed = loginSchema.parse({
      email: '  User@Example.COM ',
      password: 'secret',
    });
    expect(parsed.email).toBe('user@example.com');
  });

  it('rejects invalid emails', () => {
    expect(
      loginSchema.safeParse({ email: 'not-an-email', password: 'x' }).success,
    ).toBe(false);
  });

  it('enforces a minimum password length', () => {
    expect(passwordSchema.safeParse('short').success).toBe(false);
    expect(passwordSchema.safeParse('long-enough').success).toBe(true);
  });

  it('rejects passwords longer than the bcrypt limit', () => {
    expect(passwordSchema.safeParse('a'.repeat(73)).success).toBe(false);
  });

  it('accepts customer and provider intent without a role field', () => {
    const customer = signupSchema.parse({
      email: 'customer@example.com',
      password: 'long-enough',
      fullName: 'Customer',
      accountIntent: 'customer',
    });
    expect(customer).not.toHaveProperty('role');

    const provider = signupSchema.parse({
      email: 'provider@example.com',
      password: 'long-enough',
      fullName: 'Provider',
      accountIntent: 'provider',
      providerKind: 'barber',
    });
    expect(provider.accountIntent).toBe('provider');
  });

  it('rejects unknown provider kinds', () => {
    const result = signupSchema.safeParse({
      email: 'provider@example.com',
      password: 'long-enough',
      fullName: 'Provider',
      accountIntent: 'provider',
      providerKind: 'admin',
    });
    expect(result.success).toBe(false);
  });

  it('validates password reset input', () => {
    expect(
      forgotPasswordSchema.safeParse({ email: 'a@b.co' }).success,
    ).toBe(true);
    expect(forgotPasswordSchema.safeParse({ email: 'bad' }).success).toBe(false);
  });
});
