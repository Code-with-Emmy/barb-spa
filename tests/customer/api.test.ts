// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockGetAuthContext = vi.fn();
const mockSubmitVerifiedReview = vi.fn();
const mockToggleFavouriteProvider = vi.fn();
const mockOpenBookingDispute = vi.fn();

vi.mock('@/lib/auth-server', () => ({
  getAuthContext: (...args: unknown[]) => mockGetAuthContext(...args),
}));

vi.mock('@/lib/services/customer-service', () => ({
  submitVerifiedReview: (...args: unknown[]) => mockSubmitVerifiedReview(...args),
  toggleFavouriteProvider: (...args: unknown[]) =>
    mockToggleFavouriteProvider(...args),
  openBookingDispute: (...args: unknown[]) => mockOpenBookingDispute(...args),
}));

import { POST as postReview } from '@/app/api/reviews/route';
import { POST as postFavourite } from '@/app/api/favourites/route';
import { POST as postDispute } from '@/app/api/disputes/route';

const BOOKING_ID = '00000000-0000-4000-8000-000000003001';
const PROVIDER_ID = '00000000-0000-4000-8000-000000002101';

describe('Phase 8 Customer Account APIs', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('requires authentication and validates review ratings', async () => {
    mockGetAuthContext.mockResolvedValueOnce({ user: null, profile: null });
    const unauth = await postReview(
      new Request('http://localhost/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingId: BOOKING_ID, rating: 5 }),
      }),
    );
    expect(unauth.status).toBe(401);

    mockGetAuthContext.mockResolvedValueOnce({
      user: { id: 'cust-1' },
      profile: { id: 'cust-1', role: 'customer' },
    });
    const badRating = await postReview(
      new Request('http://localhost/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingId: BOOKING_ID, rating: 7 }),
      }),
    );
    expect(badRating.status).toBe(400);
  });

  it('toggles favourites and opens support disputes', async () => {
    mockGetAuthContext.mockResolvedValue({
      user: { id: 'cust-1' },
      profile: { id: 'cust-1', role: 'customer' },
    });

    mockToggleFavouriteProvider.mockResolvedValueOnce({ saved: true });
    const favRes = await postFavourite(
      new Request('http://localhost/api/favourites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ providerId: PROVIDER_ID }),
      }),
    );
    expect(favRes.status).toBe(200);
    expect((await favRes.json()).saved).toBe(true);

    mockOpenBookingDispute.mockResolvedValueOnce({ id: 'disp-1', status: 'open' });
    const dispRes = await postDispute(
      new Request('http://localhost/api/disputes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingId: BOOKING_ID,
          reasonCategory: 'service_quality',
          description: 'Service started over 1 hour late.',
        }),
      }),
    );
    expect(dispRes.status).toBe(201);
  });
});
