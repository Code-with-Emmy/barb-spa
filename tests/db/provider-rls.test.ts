// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { createTestDatabase, seedUser, setActor } from './harness';

const uuid = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

const IDS = {
  ownerA: uuid(301),
  staffA: uuid(302),
  ownerB: uuid(303),
  admin: uuid(304),
  providerA: uuid(401),
  providerB: uuid(402),
};

describe('Phase 4 Provider Onboarding & Availability RLS', () => {
  let db: PGlite;

  beforeAll(async () => {
    db = await createTestDatabase();

    await seedUser(db, { id: IDS.ownerA, role: 'customer', fullName: 'Owner A' });
    await seedUser(db, { id: IDS.staffA, role: 'staff', fullName: 'Staff A' });
    await seedUser(db, { id: IDS.ownerB, role: 'customer', fullName: 'Owner B' });
    await seedUser(db, { id: IDS.admin, role: 'admin', fullName: 'Admin' });

    // Owner A creates a draft provider as an authenticated user
    await setActor(db, 'authenticated', IDS.ownerA);
    await db.query(
      `insert into public.providers (
         id, owner_profile_id, provider_type, display_name, slug, status
       ) values ($1, $2, 'business', 'Studio Alpha', 'studio-alpha', 'draft')`,
      [IDS.providerA, IDS.ownerA],
    );

    await setActor(db, 'service_role');
    await db.query(
      `insert into public.provider_members (provider_id, profile_id, role)
       values ($1, $2, 'owner'), ($1, $3, 'staff')`,
      [IDS.providerA, IDS.ownerA, IDS.staffA],
    );

    await db.query(
      `insert into public.provider_availability_rules (provider_id, day_of_week, start_time, end_time, is_available)
       values ($1, 1, '09:00', '18:00', true)`,
      [IDS.providerA],
    );

    await db.query(
      `insert into public.provider_availability_exceptions (provider_id, exception_date, is_closed, reason)
       values ($1, '2026-12-25', true, 'Christmas Day')`,
      [IDS.providerA],
    );

    // Owner B creates a separate draft provider
    await setActor(db, 'authenticated', IDS.ownerB);
    await db.query(
      `insert into public.providers (
         id, owner_profile_id, provider_type, display_name, slug, status
       ) values ($1, $2, 'independent', 'Studio Beta', 'studio-beta', 'draft')`,
      [IDS.providerB, IDS.ownerB],
    );

    await setActor(db, 'service_role');
    await db.query(
      `insert into public.provider_availability_rules (provider_id, day_of_week, start_time, end_time, is_available)
       values ($1, 2, '10:00', '19:00', true)`,
      [IDS.providerB],
    );
  }, 30_000);

  afterAll(async () => {
    await db.close();
  });

  it('prevents providers from self-approving or self-verifying', async () => {
    await setActor(db, 'authenticated', IDS.ownerA);

    await expect(
      db.query(
        `update public.providers set status = 'approved' where id = $1`,
        [IDS.providerA],
      ),
    ).rejects.toThrow(/Only administrators can approve/i);

    await db.query(
      `update public.providers set verification_status = 'verified' where id = $1`,
      [IDS.providerA],
    );

    const check = await db.query<{ verification_status: string; published_at: string | null }>(
      `select verification_status, published_at from public.providers where id = $1`,
      [IDS.providerA],
    );
    expect(check.rows[0]?.verification_status).toBe('unverified');
    expect(check.rows[0]?.published_at).toBeNull();
  });

  it('isolates availability rules and exceptions between providers', async () => {
    await setActor(db, 'authenticated', IDS.ownerA);

    const rules = await db.query<{ provider_id: string }>(
      `select provider_id from public.provider_availability_rules`,
    );
    expect(rules.rows.map((r) => r.provider_id)).toEqual([IDS.providerA]);

    const crossInsert = await db
      .query(
        `insert into public.provider_availability_rules (provider_id, day_of_week, start_time, end_time, is_available)
         values ($1, 3, '09:00', '17:00', true)`,
        [IDS.providerB],
      )
      .then(() => true)
      .catch(() => false);
    expect(crossInsert).toBe(false);
  });

  it('allows staff members to read schedule but blocks manager-only mutations', async () => {
    await setActor(db, 'authenticated', IDS.staffA);

    const rules = await db.query<{ provider_id: string }>(
      `select provider_id from public.provider_availability_rules`,
    );
    expect(rules.rows).toHaveLength(1);

    const staffWrite = await db
      .query(
        `insert into public.provider_availability_exceptions (provider_id, exception_date, is_closed, reason)
         values ($1, '2026-12-26', true, 'Unauthorized')`,
        [IDS.providerA],
      )
      .then(() => true)
      .catch(() => false);
    expect(staffWrite).toBe(false);
  });

  it('exposes availability publicly only after admin approval and publishing', async () => {
    await setActor(db, 'anon');
    const beforeApproval = await db.query(
      `select id from public.provider_availability_rules`,
    );
    expect(beforeApproval.rows).toHaveLength(0);

    await setActor(db, 'authenticated', IDS.admin);
    await db.query(
      `update public.providers set status = 'approved', published_at = now() where id = $1`,
      [IDS.providerA],
    );

    await setActor(db, 'anon');
    const afterApproval = await db.query<{ provider_id: string }>(
      `select provider_id from public.provider_availability_rules`,
    );
    expect(afterApproval.rows.map((r) => r.provider_id)).toEqual([IDS.providerA]);
  });
});
