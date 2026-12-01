// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resetRateLimitStore } from '@/lib/security/rate-limit';

const mocks = vi.hoisted(() => ({
  createServerSupabaseClient: vi.fn(),
}));

vi.mock('@/lib/supabase/config', () => ({ isSupabaseConfigured: true }));
vi.mock('@/lib/supabase/server', () => ({
  createServerSupabaseClient: mocks.createServerSupabaseClient,
}));
vi.mock('@/lib/logger', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}));

const { POST: login } = await import('@/app/api/auth/login/route');
const { POST: signup } = await import('@/app/api/auth/signup/route');
const { POST: logout } = await import('@/app/api/auth/logout/route');
const { POST: forgot } = await import('@/app/api/auth/forgot-password/route');
const { POST: reset } = await import('@/app/api/auth/reset-password/route');

type Profile = { role: string; status: string } | null;

function fakeClient(options: {
  profile?: Profile;
  signIn?: unknown;
  signUp?: unknown;
  user?: { id: string } | null;
  updateUser?: unknown;
  reset?: unknown;
  resend?: unknown;
  signOut?: unknown;
}) {
  const maybeSingle = vi
    .fn()
    .mockResolvedValue({ data: options.profile ?? null });
  const from = vi.fn(() => ({
    select: vi.fn(() => ({
      eq: vi.fn(() => ({ maybeSingle })),
    })),
  }));

  return {
    auth: {
      signInWithPassword: vi
        .fn()
        .mockResolvedValue(
          options.signIn ?? { data: { user: { id: 'user-1' } }, error: null },
        ),
      signUp: vi.fn().mockResolvedValue(
        options.signUp ?? {
          data: { user: { id: 'user-1' }, session: null },
          error: null,
        },
      ),
      signOut: vi.fn().mockResolvedValue(options.signOut ?? { error: null }),
      resetPasswordForEmail: vi
        .fn()
        .mockResolvedValue(options.reset ?? { error: null }),
      resend: vi.fn().mockResolvedValue(options.resend ?? { error: null }),
      getUser: vi
        .fn()
        .mockResolvedValue({ data: { user: options.user ?? null } }),
      updateUser: vi.fn().mockResolvedValue(options.updateUser ?? { error: null }),
    },
    from,
  };
}

function post(path: string, body: unknown, ip = '203.0.113.10') {
  return new Request(`https://barb-spa.test${path}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-forwarded-for': ip,
    },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

beforeEach(() => {
  resetRateLimitStore();
  mocks.createServerSupabaseClient.mockReset();
});

describe('POST /api/auth/login', () => {
  it('rejects malformed JSON', async () => {
    mocks.createServerSupabaseClient.mockResolvedValue(fakeClient({}));
    const response = await login(post('/api/auth/login', '{bad'));
    expect(response.status).toBe(400);
  });

  it('returns a generic error for invalid credentials', async () => {
    mocks.createServerSupabaseClient.mockResolvedValue(
      fakeClient({
        signIn: { data: { user: null }, error: { message: 'invalid' } },
      }),
    );
    const response = await login(
      post('/api/auth/login', {
        email: 'user@example.com',
        password: 'password123',
      }),
    );
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({
      error: 'Invalid email or password.',
    });
  });

  it('sends customers to their account and ignores privileged redirects', async () => {
    mocks.createServerSupabaseClient.mockResolvedValue(
      fakeClient({ profile: { role: 'customer', status: 'active' } }),
    );
    const response = await login(
      post('/api/auth/login', {
        email: 'user@example.com',
        password: 'password123',
        next: '/admin/dashboard',
      }),
    );
    expect(response.status).toBe(200);
    expect((await response.json()).redirectTo).toBe('/account');
  });

  it('respects an allowed redirect for the actual role', async () => {
    mocks.createServerSupabaseClient.mockResolvedValue(
      fakeClient({ profile: { role: 'staff', status: 'active' } }),
    );
    const response = await login(
      post('/api/auth/login', {
        email: 'staff@example.com',
        password: 'password123',
        next: '/staff/dashboard',
      }),
    );
    expect((await response.json()).redirectTo).toBe('/staff/dashboard');
  });

  it('sends administrators to the admin dashboard', async () => {
    mocks.createServerSupabaseClient.mockResolvedValue(
      fakeClient({ profile: { role: 'admin', status: 'active' } }),
    );
    const response = await login(
      post('/api/auth/login', {
        email: 'admin@example.com',
        password: 'password123',
      }),
    );
    expect((await response.json()).redirectTo).toBe('/admin/dashboard');
  });

  it('denies inactive accounts and clears the session', async () => {
    const client = fakeClient({
      profile: { role: 'admin', status: 'suspended' },
    });
    mocks.createServerSupabaseClient.mockResolvedValue(client);
    const response = await login(
      post('/api/auth/login', {
        email: 'admin@example.com',
        password: 'password123',
      }),
    );
    expect(response.status).toBe(403);
    expect(client.auth.signOut).toHaveBeenCalled();
  });

  it('rate limits repeated attempts per IP', async () => {
    mocks.createServerSupabaseClient.mockResolvedValue(fakeClient({}));
    const attempts = [];
    for (let i = 0; i < 11; i += 1) {
      attempts.push(
        await login(
          post(
            '/api/auth/login',
            { email: 'user@example.com', password: 'password123' },
            '198.51.100.7',
          ),
        ),
      );
    }
    expect(attempts.slice(0, 10).every((r) => r.status !== 429)).toBe(true);
    expect(attempts[10].status).toBe(429);
  });
});

describe('POST /api/auth/signup', () => {
  it('validates the password before calling Supabase', async () => {
    mocks.createServerSupabaseClient.mockResolvedValue(fakeClient({}));
    const response = await signup(
      post('/api/auth/signup', {
        email: 'new@example.com',
        password: 'short',
        fullName: 'New User',
      }),
    );
    expect(response.status).toBe(400);
  });

  it('never sends a privileged role, even for provider intent', async () => {
    const client = fakeClient({});
    mocks.createServerSupabaseClient.mockResolvedValue(client);

    const response = await signup(
      post('/api/auth/signup', {
        email: 'provider@example.com',
        password: 'password123',
        fullName: 'Provider',
        accountIntent: 'provider',
        providerKind: 'barber',
      }),
    );

    expect(response.status).toBe(201);
    const call = client.auth.signUp.mock.calls[0][0];
    expect(call.options.data).not.toHaveProperty('role');
    expect(call.options.data.account_intent).toBe('provider');
    expect(call.options.data.provider_kind).toBe('barber');
    expect(call.options.emailRedirectTo).toContain('/auth/callback');

    const body = await response.json();
    expect(body.requiresEmailVerification).toBe(true);
  });
});

describe('POST /api/auth/forgot-password', () => {
  it('does not reveal whether the account exists', async () => {
    const client = fakeClient({ reset: { error: { code: 'not_found' } } });
    mocks.createServerSupabaseClient.mockResolvedValue(client);

    const response = await forgot(
      post('/api/auth/forgot-password', { email: 'missing@example.com' }),
    );
    expect(response.status).toBe(200);
    expect((await response.json()).ok).toBe(true);
    expect(client.auth.resetPasswordForEmail).toHaveBeenCalled();
  });
});

describe('POST /api/auth/reset-password', () => {
  it('requires a recovery session', async () => {
    mocks.createServerSupabaseClient.mockResolvedValue(
      fakeClient({ user: null }),
    );
    const response = await reset(
      post('/api/auth/reset-password', { password: 'password123' }),
    );
    expect(response.status).toBe(401);
  });

  it('updates the password and revokes other sessions', async () => {
    const client = fakeClient({ user: { id: 'user-1' } });
    mocks.createServerSupabaseClient.mockResolvedValue(client);

    const response = await reset(
      post('/api/auth/reset-password', { password: 'password123' }),
    );
    expect(response.status).toBe(200);
    expect(client.auth.updateUser).toHaveBeenCalledWith({
      password: 'password123',
    });
    expect(client.auth.signOut).toHaveBeenCalledWith({ scope: 'others' });
  });
});

describe('POST /api/auth/logout', () => {
  it('clears the Supabase session', async () => {
    const client = fakeClient({});
    mocks.createServerSupabaseClient.mockResolvedValue(client);

    const response = await logout();
    expect(response.status).toBe(200);
    expect(client.auth.signOut).toHaveBeenCalled();
  });
});
