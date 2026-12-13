// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockGetAuthContext = vi.fn();
const mockGetAvailableSlotsForService = vi.fn();
const mockCreateBookingViaRpc = vi.fn();

vi.mock('@/lib/auth-server', () => ({
  getAuthContext: (...args: unknown[]) => mockGetAuthContext(...args),
}));

vi.mock('@/lib/services/booking-service', () => ({
  getAvailableSlotsForService: (...args: unknown[]) =>
    mockGetAvailableSlotsForService(...args),
  createBookingViaRpc: (...args: unknown[]) =>
    mockCreateBookingViaRpc(...args),
  listBookingsForCustomer: vi.fn(async () => []),
}));

import { GET as getAvailability } from '@/app/api/availability/route';
import { POST as postBooking } from '@/app/api/bookings/route';

const PROVIDER_ID = '00000000-0000-4000-8000-000000000601';
const SERVICE_ID = '00000000-0000-4000-8000-000000000701';

describe('Phase 5 Booking & Availability APIs', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns slots from /api/availability and rejects invalid dates', async () => {
    mockGetAvailableSlotsForService.mockResolvedValueOnce({
      configured: true,
      timezone: 'Africa/Lagos',
      slots: [
        {
          startsAt: '2026-12-20T09:00:00.000Z',
          endsAt: '2026-12-20T09:45:00.000Z',
          labelLagos: '10:00 AM',
        },
      ],
    });

    const okRes = await getAvailability(
      new Request(
        `http://localhost/api/availability?providerId=${PROVIDER_ID}&serviceId=${SERVICE_ID}&date=2026-12-20`,
      ),
    );
    expect(okRes.status).toBe(200);
    expect((await okRes.json()).slots).toHaveLength(1);

    const badRes = await getAvailability(
      new Request(
        `http://localhost/api/availability?providerId=${PROVIDER_ID}&serviceId=${SERVICE_ID}&date=20-12-2026`,
      ),
    );
    expect(badRes.status).toBe(400);
  });

  it('requires auth for /api/bookings and maps SLOT_UNAVAILABLE to 409', async () => {
    mockGetAuthContext.mockResolvedValueOnce({ user: null, profile: null });
    const unauthRes = await postBooking(
      new Request('http://localhost/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      }),
    );
    expect(unauthRes.status).toBe(401);

    mockGetAuthContext.mockResolvedValueOnce({
      user: { id: 'cust-1', email: 'c@example.com' },
      profile: { id: 'cust-1', role: 'customer' },
    });
    mockCreateBookingViaRpc.mockRejectedValueOnce(
      new Error('SLOT_UNAVAILABLE: Selected time slot is no longer available'),
    );

    const conflictRes = await postBooking(
      new Request('http://localhost/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          providerId: PROVIDER_ID,
          serviceId: SERVICE_ID,
          serviceMode: 'in_store',
          startsAt: '2026-12-20T10:00:00+01:00',
          endsAt: '2026-12-20T10:45:00+01:00',
        }),
      }),
    );
    expect(conflictRes.status).toBe(409);
  });
});
