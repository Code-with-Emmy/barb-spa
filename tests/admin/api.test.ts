// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockGetAuthContext = vi.fn();
const mockAdminReviewProvider = vi.fn();
const mockAdminUpdateCommissionRule = vi.fn();

vi.mock('@/lib/auth-server', () => ({
  getAuthContext: (...args: unknown[]) => mockGetAuthContext(...args),
}));

vi.mock('@/lib/services/admin-service', () => ({
  adminReviewProvider: (...args: unknown[]) => mockAdminReviewProvider(...args),
  adminUpdateCommissionRule: (...args: unknown[]) =>
    mockAdminUpdateCommissionRule(...args),
}));

import { POST as postReviewProvider } from '@/app/api/admin/providers/[id]/review/route';
import { POST as postCommission } from '@/app/api/admin/commissions/route';

const PROVIDER_ID = '00000000-0000-4000-8000-000000001101';

describe('Phase 7 Admin Operations API Permission Matrix', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects non-admin roles with 403', async () => {
    mockGetAuthContext.mockResolvedValueOnce({
      user: { id: 'u1', email: 'c@example.com' },
      profile: { id: 'u1', role: 'customer' },
    });

    const res = await postReviewProvider(
      new Request(`http://localhost/api/admin/providers/${PROVIDER_ID}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision: 'approved' }),
      }),
      { params: Promise.resolve({ id: PROVIDER_ID }) },
    );
    expect(res.status).toBe(403);
    expect(mockAdminReviewProvider).not.toHaveBeenCalled();

    mockGetAuthContext.mockResolvedValueOnce({
      user: { id: 'u2', email: 'staff@example.com' },
      profile: { id: 'u2', role: 'staff' },
    });

    const staffCommissionRes = await postCommission(
      new Request('http://localhost/api/admin/commissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Test',
          commissionBps: 1200,
          reason: 'Unauthorized change',
        }),
      }),
    );
    expect(staffCommissionRes.status).toBe(403);
    expect(mockAdminUpdateCommissionRule).not.toHaveBeenCalled();
  });

  it('allows admin role to update commission rules', async () => {
    mockGetAuthContext.mockResolvedValueOnce({
      user: { id: 'admin-1', email: 'admin@example.com' },
      profile: { id: 'admin-1', role: 'admin' },
    });
    mockAdminUpdateCommissionRule.mockResolvedValueOnce({
      id: 'rule-1',
      commission_bps: 1200,
    });

    const res = await postCommission(
      new Request('http://localhost/api/admin/commissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Pilot Rate',
          commissionBps: 1200,
          fixedFeeNgn: 0,
          reason: 'Approved finance change',
        }),
      }),
    );
    expect(res.status).toBe(200);
    expect((await res.json()).rule.commission_bps).toBe(1200);
  });
});
