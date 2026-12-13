// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { createTestDatabase, seedUser, setActor } from './harness';

const uuid = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

const IDS = {
  customer: uuid(1001),
  owner: uuid(1002),
  admin: uuid(1003),
  provider: uuid(1101),
  verification: uuid(1201),
  service: uuid(1301),
  dispute: uuid(1401),
};

describe('Phase 7 Admin Operations, Verification Gate & Immutable Audit', () => {
  let db: PGlite;
  let bookingId: string;

  beforeAll(async () => {
    db = await createTestDatabase();

    await seedUser(db, { id: IDS.customer, role: 'customer', fullName: 'Customer' });
    await seedUser(db, { id: IDS.owner, role: 'staff', fullName: 'Owner' });
    await seedUser(db, { id: IDS.admin, role: 'admin', fullName: 'Admin' });

    await setActor(db, 'service_role');
    await db.query(
      `insert into public.providers (
         id, owner_profile_id, provider_type, display_name, slug, status
       ) values ($1, $2, 'business', 'Yaba Braids & Spa', 'yaba-braids', 'submitted')`,
      [IDS.provider, IDS.owner],
    );

    await db.query(
      `insert into public.provider_verifications (
         id, provider_id, verification_type, status, document_type, document_storage_path
       ) values ($1, $2, 'business', 'pending', 'CAC', 'verifications/yaba-cac.pdf')`,
      [IDS.verification, IDS.provider],
    );

    await db.query(
      `insert into public.services (
         id, provider_id, name, slug, price, duration, category,
         duration_minutes, in_store_price_kobo, booking_mode,
         is_in_store, is_at_home, is_published, is_active
       ) values ($1, $2, 'Knotless Braids', 'knotless-braids', 25000, 120, 'package', 120, 2500000, 'instant', true, false, true, true)`,
      [IDS.service, IDS.provider],
    );
  }, 30_000);

  afterAll(async () => {
    await db.close();
  });

  it('blocks non-admin callers from all admin RPCs', async () => {
    await setActor(db, 'authenticated', IDS.customer);

    await expect(
      db.query(`select * from public.admin_review_verification($1, 'approved')`, [
        IDS.verification,
      ]),
    ).rejects.toThrow(/FORBIDDEN/i);

    await expect(
      db.query(`select * from public.admin_review_provider($1, 'approved')`, [
        IDS.provider,
      ]),
    ).rejects.toThrow(/FORBIDDEN/i);

    await expect(
      db.query(
        `select * from public.admin_update_commission_rule(1200, 0, 'Hack', 'nope')`,
      ),
    ).rejects.toThrow(/FORBIDDEN/i);
  });

  it('prevents approving a provider without an approved verification record', async () => {
    await setActor(db, 'authenticated', IDS.admin);

    await expect(
      db.query(
        `select * from public.admin_review_provider($1, 'approved', 'Try early approval')`,
        [IDS.provider],
      ),
    ).rejects.toThrow(/VERIFICATION_REQUIRED/i);

    // Approve verification first, then approve provider
    await db.query(
      `select * from public.admin_review_verification($1, 'approved', 'CAC verified')`,
      [IDS.verification],
    );

    const approved = await db.query<{ status: string; verification_status: string }>(
      `select status, verification_status from public.admin_review_provider($1, 'approved', 'Ready')`,
      [IDS.provider],
    );
    expect(approved.rows[0]?.status).toBe('approved');
    expect(approved.rows[0]?.verification_status).toBe('verified');
  });

  it('enforces append-only immutability on admin_activity_logs', async () => {
    await setActor(db, 'service_role');

    const logs = await db.query<{ id: string }>(
      `select id from public.admin_activity_logs limit 1`,
    );
    expect(logs.rows).toHaveLength(1);

    await expect(
      db.query(`update public.admin_activity_logs set action = 'tampered' where id = $1`, [
        logs.rows[0].id,
      ]),
    ).rejects.toThrow(/AUDIT_IMMUTABLE/i);

    await expect(
      db.query(`delete from public.admin_activity_logs where id = $1`, [
        logs.rows[0].id,
      ]),
    ).rejects.toThrow(/AUDIT_IMMUTABLE/i);
  });

  it('supports dispute lifecycle and prevents self-suspension', async () => {
    await setActor(db, 'authenticated', IDS.customer);
    const held = await db.query<{ id: string }>(
      `select id from public.create_marketplace_booking($1, $2, 'in_store', '2026-12-24T10:00:00+01:00', '2026-12-24T12:00:00+01:00', null, null, null, null, 'dispute-booking-1')`,
      [IDS.provider, IDS.service],
    );
    bookingId = held.rows[0].id;

    await db.query(
      `insert into public.disputes (id, booking_id, opened_by, against_provider_id, reason_category, description)
       values ($1, $2, $3, $4, 'service_quality', 'Provider arrived 90 minutes late.')`,
      [IDS.dispute, bookingId, IDS.customer, IDS.provider],
    );

    await setActor(db, 'authenticated', IDS.admin);
    const resolved = await db.query<{ status: string }>(
      `select status from public.admin_resolve_dispute($1, 'resolved_customer_refund', 'Confirmed late arrival')`,
      [IDS.dispute],
    );
    expect(resolved.rows[0]?.status).toBe('resolved_customer_refund');

    await expect(
      db.query(
        `select * from public.admin_set_account_status($1, 'suspended', 'Self')`,
        [IDS.admin],
      ),
    ).rejects.toThrow(/SELF_MODIFICATION_FORBIDDEN/i);
  });
});
