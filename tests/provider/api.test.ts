// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockGetAuthContext = vi.fn();
const mockGetProviderWorkspaceForUser = vi.fn();
const mockUpsertProviderDraft = vi.fn();
const mockSubmitProviderForReviewWithValidation = vi.fn();
const mockUpsertProviderService = vi.fn();

vi.mock('@/lib/auth-server', () => ({
  getAuthContext: (...args: unknown[]) => mockGetAuthContext(...args),
}));

vi.mock('@/lib/services/provider-service', () => ({
  computeProviderCompleteness: vi.fn(() => ({
    scorePercent: 0,
    readyToSubmit: false,
    missingItems: [],
    checks: {
      hasProfileBasics: false,
      hasLocationOrArea: false,
      hasActiveService: false,
      hasAvailability: false,
      hasVerificationDoc: false,
    },
  })),
  getProviderWorkspaceForUser: (...args: unknown[]) =>
    mockGetProviderWorkspaceForUser(...args),
  upsertProviderDraft: (...args: unknown[]) =>
    mockUpsertProviderDraft(...args),
  submitProviderForReviewWithValidation: (...args: unknown[]) =>
    mockSubmitProviderForReviewWithValidation(...args),
  upsertProviderService: (...args: unknown[]) =>
    mockUpsertProviderService(...args),
}));

import { GET as getOnboarding, POST as postOnboarding } from '@/app/api/provider/onboarding/route';
import { POST as postSubmit } from '@/app/api/provider/submit/route';
import { POST as postService } from '@/app/api/provider/services/route';

const USER_ID = '00000000-0000-4000-8000-000000000301';
const PROVIDER_ID = '00000000-0000-4000-8000-000000000401';

describe('Provider API routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects unauthenticated callers with 401', async () => {
    mockGetAuthContext.mockResolvedValueOnce({ user: null, profile: null });
    const res = await getOnboarding(
      new Request('http://localhost/api/provider/onboarding'),
    );
    expect(res.status).toBe(401);
  });

  it('saves provider draft for authenticated user', async () => {
    mockGetAuthContext.mockResolvedValueOnce({
      user: { id: USER_ID, email: 'owner@example.com' },
      profile: { id: USER_ID, role: 'customer' },
    });
    mockUpsertProviderDraft.mockResolvedValueOnce({
      id: PROVIDER_ID,
      slug: 'lekki-sharp-studio',
      status: 'draft',
    });

    const res = await postOnboarding(
      new Request('http://localhost/api/provider/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          providerType: 'business',
          displayName: 'Lekki Sharp Studio',
          slug: 'lekki-sharp-studio',
        }),
      }),
    );

    expect(res.status).toBe(200);
    expect((await res.json()).provider.status).toBe('draft');
  });

  it('returns 400 when submit fails readiness checks', async () => {
    mockGetAuthContext.mockResolvedValueOnce({
      user: { id: USER_ID, email: 'owner@example.com' },
      profile: { id: USER_ID, role: 'customer' },
    });
    mockSubmitProviderForReviewWithValidation.mockRejectedValueOnce(
      new Error('Complete required items before submitting: Add at least one service'),
    );

    const res = await postSubmit(
      new Request('http://localhost/api/provider/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ providerId: PROVIDER_ID }),
      }),
    );
    expect(res.status).toBe(400);
  });

  it('validates and creates a provider service', async () => {
    mockGetAuthContext.mockResolvedValueOnce({
      user: { id: USER_ID, email: 'owner@example.com' },
      profile: { id: USER_ID, role: 'customer' },
    });
    mockUpsertProviderService.mockResolvedValueOnce({
      id: 'svc-1',
      name: 'Executive Fade',
    });

    const res = await postService(
      new Request('http://localhost/api/provider/services', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          providerId: PROVIDER_ID,
          name: 'Executive Fade',
          durationMinutes: 45,
          isInStore: true,
          inStorePriceNgn: 15000,
        }),
      }),
    );
    expect(res.status).toBe(200);
    expect((await res.json()).service.name).toBe('Executive Fade');
  });
});
