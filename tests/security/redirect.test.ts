// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  defaultRedirectForRole,
  isPathAllowedForRole,
  sanitizeRedirectPath,
} from '@/lib/api';

describe('redirect sanitisation', () => {
  it('accepts same-origin absolute paths', () => {
    expect(sanitizeRedirectPath('/account')).toBe('/account');
    expect(sanitizeRedirectPath('/staff/dashboard?tab=1')).toBe(
      '/staff/dashboard?tab=1',
    );
  });

  it.each([
    'https://evil.example',
    '//evil.example',
    '/\\evil.example',
    'javascript:alert(1)',
    'account',
    '',
    null,
    undefined,
    42,
  ])('rejects unsafe target %p', (value) => {
    expect(sanitizeRedirectPath(value)).toBe('/account');
  });

  it('falls back to a custom path when provided', () => {
    expect(sanitizeRedirectPath('https://evil.example', '/')).toBe('/');
  });
});

describe('role-based destinations', () => {
  it('maps roles to their default area', () => {
    expect(defaultRedirectForRole('admin')).toBe('/admin/dashboard');
    expect(defaultRedirectForRole('staff')).toBe('/staff/dashboard');
    expect(defaultRedirectForRole('customer')).toBe('/account');
    expect(defaultRedirectForRole(null)).toBe('/account');
  });

  it('prevents lower-privilege roles from choosing privileged paths', () => {
    expect(isPathAllowedForRole('/admin/dashboard', 'customer')).toBe(false);
    expect(isPathAllowedForRole('/admin/dashboard', 'staff')).toBe(false);
    expect(isPathAllowedForRole('/staff/dashboard', 'customer')).toBe(false);
    expect(isPathAllowedForRole('/staff/dashboard', 'staff')).toBe(true);
    expect(isPathAllowedForRole('/account', 'customer')).toBe(true);
    expect(isPathAllowedForRole('/admin/dashboard', 'admin')).toBe(true);
  });
});
