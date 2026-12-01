// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  createServerSupabaseClient: vi.fn(),
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`);
  }),
}));

vi.mock('server-only', () => ({}));
vi.mock('next/navigation', () => ({ redirect: mocks.redirect }));
vi.mock('@/lib/supabase/server', () => ({
  createServerSupabaseClient: mocks.createServerSupabaseClient,
}));

const { requireUser, requireRole } = await import('@/lib/auth-server');

function clientFor(
  user: { id: string; email?: string | null } | null,
  profile: { role: string; status: string } | null,
) {
  const maybeSingle = vi.fn().mockResolvedValue({ data: profile });
  return {
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user } }),
    },
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({ maybeSingle })),
      })),
    })),
  };
}

beforeEach(() => {
  mocks.createServerSupabaseClient.mockReset();
  mocks.redirect.mockClear();
});

describe('requireUser', () => {
  it('redirects an expired or anonymous session to sign in', async () => {
    mocks.createServerSupabaseClient.mockResolvedValue(clientFor(null, null));

    await expect(requireUser('/account')).rejects.toThrow(
      'REDIRECT:/auth/login?next=%2Faccount',
    );
  });

  it('redirects inactive accounts out of protected areas', async () => {
    mocks.createServerSupabaseClient.mockResolvedValue(
      clientFor({ id: 'user-1' }, { role: 'customer', status: 'suspended' }),
    );

    await expect(requireUser('/account')).rejects.toThrow(
      'REDIRECT:/auth/login?error=inactive',
    );
  });

  it('returns the authenticated profile for active users', async () => {
    mocks.createServerSupabaseClient.mockResolvedValue(
      clientFor(
        { id: 'user-1', email: 'user@example.com' },
        { role: 'customer', status: 'active' },
      ),
    );

    const context = await requireUser('/account');
    expect(context.user.id).toBe('user-1');
    expect(context.profile.role).toBe('customer');
  });
});

describe('requireRole', () => {
  it('rejects customers from administrative areas', async () => {
    mocks.createServerSupabaseClient.mockResolvedValue(
      clientFor({ id: 'user-1' }, { role: 'customer', status: 'active' }),
    );

    await expect(requireRole(['admin'], '/admin/dashboard')).rejects.toThrow(
      'REDIRECT:/account?error=forbidden',
    );
  });

  it('rejects staff from administrative areas', async () => {
    mocks.createServerSupabaseClient.mockResolvedValue(
      clientFor({ id: 'user-1' }, { role: 'staff', status: 'active' }),
    );

    await expect(requireRole(['admin'], '/admin/dashboard')).rejects.toThrow(
      'REDIRECT:/account?error=forbidden',
    );
  });

  it('allows administrators into administrative areas', async () => {
    mocks.createServerSupabaseClient.mockResolvedValue(
      clientFor({ id: 'admin-1' }, { role: 'admin', status: 'active' }),
    );

    const context = await requireRole(['admin'], '/admin/dashboard');
    expect(context.profile.role).toBe('admin');
  });

  it('allows staff into provider areas', async () => {
    mocks.createServerSupabaseClient.mockResolvedValue(
      clientFor({ id: 'staff-1' }, { role: 'staff', status: 'active' }),
    );

    const context = await requireRole(
      ['staff', 'admin'],
      '/staff/dashboard',
    );
    expect(context.profile.role).toBe('staff');
  });
});
