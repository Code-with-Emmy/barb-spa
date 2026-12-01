// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

const requiredFiles = [
  'src/app/page.tsx',
  'src/app/book/page.tsx',
  'src/app/account/page.tsx',
  'src/app/auth/login/page.tsx',
  'src/app/auth/signup/page.tsx',
  'src/app/auth/forgot-password/page.tsx',
  'src/app/auth/reset-password/page.tsx',
  'src/app/auth/verify-email/page.tsx',
  'src/app/auth/callback/route.ts',
  'src/app/admin/dashboard/layout.tsx',
  'src/app/admin/dashboard/page.tsx',
  'src/app/staff/dashboard/layout.tsx',
  'src/app/staff/dashboard/page.tsx',
  'src/app/api/health/route.ts',
  'src/app/api/auth/login/route.ts',
  'src/app/api/auth/signup/route.ts',
  'src/app/api/auth/logout/route.ts',
  'src/app/api/auth/forgot-password/route.ts',
  'src/app/api/auth/reset-password/route.ts',
  'src/app/api/auth/resend-verification/route.ts',
  'src/middleware.ts',
];

describe('application routes', () => {
  it.each(requiredFiles)('keeps %s available', (file) => {
    expect(existsSync(path.join(ROOT, file))).toBe(true);
  });

  it('server-renders the admin and staff guards', () => {
    for (const [file, roles] of [
      ['src/app/admin/dashboard/layout.tsx', "'admin'"],
      ['src/app/staff/dashboard/layout.tsx', "'staff', 'admin'"],
    ] as const) {
      const content = readFileSync(path.join(ROOT, file), 'utf8');
      expect(content).not.toMatch(/^['"]use client['"]/m);
      expect(content).toContain('requireRole');
      expect(content).toContain(roles);
    }
  });

  it('protects the customer account route on the server', () => {
    const content = readFileSync(
      path.join(ROOT, 'src/app/account/page.tsx'),
      'utf8',
    );
    expect(content).toContain('requireUser');
    expect(content).not.toMatch(/^['"]use client['"]/m);
  });

  it('refreshes sessions and redirects anonymous visitors in middleware', () => {
    const content = readFileSync(path.join(ROOT, 'src/middleware.ts'), 'utf8');
    expect(content).toContain('updateSession');
    expect(content).toContain("'/account'");
    expect(content).toContain("'/admin'");
    expect(content).toContain("'/staff'");
  });

  it('exposes a health endpoint without database access', () => {
    const content = readFileSync(
      path.join(ROOT, 'src/app/api/health/route.ts'),
      'utf8',
    );
    expect(content).toContain("status: 'ok'");
    expect(content).not.toContain('.from(');
  });
});
