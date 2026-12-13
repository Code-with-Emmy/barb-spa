// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { createTestDatabase, seedUser, setActor } from './harness';

const uuid = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

const IDS = {
  customerA: uuid(501),
  customerB: uuid(502),
  ownerA: uuid(503),
  providerA: uuid(601),
  instantService: uuid(701),
  approvalService: uuid(702),
};

describe('Phase 5 Booking Engine Concurrency & RLS', () => {
  let db: PGlite;

  beforeAll(async () => {
    db = await createTestDatabase();

    await seedUser(db, { id: IDS.customerA, role: 'customer', fullName: 'Customer A' });
    await seedUser(db, { id: IDS.customerB, role: 'customer', fullName: 'Customer B' });
    await seedUser(db, { id: IDS.ownerA, role: 'staff', fullName: 'Owner A' });

    await setActor(db, 'service_role');

    await db.query(
      `insert into public.providers (
         id, owner_profile_id, provider_type, display_name, slug, status,
         verification_status, published_at, instant_book_enabled, at_home_enabled
       ) values ($1, $2, 'business', 'Victoria Island Grooming', 'vi-grooming', 'approved', 'verified', now(), true, true)`,
      [IDS.providerA, IDS.ownerA],
    );

    await db.query(
      `insert into public.provider_members (provider_id, profile_id, role)
       values ($1, $2, 'owner')`,
      [IDS.providerA, IDS.ownerA],
    );

    await db.query(
      `insert into public.services (
         id, provider_id, name, slug, price, duration, category,
         duration_minutes, in_store_price_kobo, booking_mode,
         is_in_store, is_at_home, is_published, is_active
       ) values
         ($1, $3, 'Instant Executive Fade', 'instant-fade', 15000, 45, 'haircut', 45, 1500000, 'instant', true, false, true, true),
         ($2, $3, 'Approval Facial Ritual', 'approval-facial', 25000, 60, 'spa', 60, 2500000, 'approval', true, false, true, true)`,
      [IDS.instantService, IDS.approvalService, IDS.providerA],
    );
  }, 30_000);

  afterAll(async () => {
    await db.close();
  });

  it('prevents double booking for the same slot and enforces idempotency', async () => {
    const startsAt = '2026-12-20T10:00:00+01:00';
    const endsAt = '2026-12-20T10:45:00+01:00';

    await setActor(db, 'authenticated', IDS.customerA);
    const first = await db.query<{ id: string; status: string }>(
      `select id, status from public.create_marketplace_booking($1, $2, 'in_store', $3, $4, null, null, null, null, $5)`,
      [IDS.providerA, IDS.instantService, startsAt, endsAt, 'idem-key-001'],
    );
    expect(first.rows[0]?.status).toBe('held');

    // Same customer with same idempotency key returns the exact same booking
    const retry = await db.query<{ id: string }>(
      `select id from public.create_marketplace_booking($1, $2, 'in_store', $3, $4, null, null, null, null, $5)`,
      [IDS.providerA, IDS.instantService, startsAt, endsAt, 'idem-key-001'],
    );
    expect(retry.rows[0]?.id).toBe(first.rows[0]?.id);

    // Second customer attempting the exact same slot gets SLOT_UNAVAILABLE
    await setActor(db, 'authenticated', IDS.customerB);
    await expect(
      db.query(
        `select id from public.create_marketplace_booking($1, $2, 'in_store', $3, $4, null, null, null, null, $5)`,
        [IDS.providerA, IDS.instantService, startsAt, endsAt, 'idem-key-002'],
      ),
    ).rejects.toThrow(/SLOT_UNAVAILABLE/i);
  });

  it('releases expired holds so the slot becomes available again', async () => {
    const startsAt = '2026-12-21T11:00:00+01:00';
    const endsAt = '2026-12-21T11:45:00+01:00';

    await setActor(db, 'authenticated', IDS.customerA);
    const held = await db.query<{ id: string }>(
      `select id from public.create_marketplace_booking($1, $2, 'in_store', $3, $4, null, null, null, null, $5)`,
      [IDS.providerA, IDS.instantService, startsAt, endsAt, 'idem-expire-01'],
    );

    // Backdate hold_expires_at & slot_holds.expires_at to simulate expiry
    await setActor(db, 'service_role');
    await db.query(
      `update public.bookings set hold_expires_at = now() - interval '1 minute' where id = $1`,
      [held.rows[0].id],
    );
    await db.query(
      `update public.slot_holds set expires_at = now() - interval '1 minute' where booking_id = $1`,
      [held.rows[0].id],
    );

    const expiredRes = await db.query<{ expire_stale_booking_holds: number }>(
      `select public.expire_stale_booking_holds()`,
    );
    expect(expiredRes.rows[0]?.expire_stale_booking_holds).toBeGreaterThanOrEqual(1);

    // Customer B can now book the released slot
    await setActor(db, 'authenticated', IDS.customerB);
    const rebooked = await db.query<{ status: string }>(
      `select status from public.create_marketplace_booking($1, $2, 'in_store', $3, $4, null, null, null, null, $5)`,
      [IDS.providerA, IDS.instantService, startsAt, endsAt, 'idem-expire-02'],
    );
    expect(rebooked.rows[0]?.status).toBe('held');
  });

  it('supports approval flow and blocks accepting a conflicting slot', async () => {
    const startsAt = '2026-12-22T14:00:00+01:00';
    const endsAt = '2026-12-22T15:00:00+01:00';

    await setActor(db, 'authenticated', IDS.customerA);
    const reqBooking = await db.query<{ id: string; status: string }>(
      `select id, status from public.create_marketplace_booking($1, $2, 'in_store', $3, $4, null, null, null, null, $5)`,
      [IDS.providerA, IDS.approvalService, startsAt, endsAt, 'idem-approval-01'],
    );
    expect(reqBooking.rows[0]?.status).toBe('requested');

    // Customer B books an instant hold overlapping the same window
    await setActor(db, 'authenticated', IDS.customerB);
    await db.query(
      `select id from public.create_marketplace_booking($1, $2, 'in_store', $3, $4, null, null, null, null, $5)`,
      [IDS.providerA, IDS.instantService, startsAt, '2026-12-22T14:45:00+01:00', 'idem-approval-conflict'],
    );

    // Provider A tries to accept Customer A's request -> blocked by SLOT_UNAVAILABLE
    await setActor(db, 'authenticated', IDS.ownerA);
    await expect(
      db.query(
        `select id from public.provider_respond_booking($1, 'accept')`,
        [reqBooking.rows[0].id],
      ),
    ).rejects.toThrow(/SLOT_UNAVAILABLE/i);
  });

  it('enforces RLS isolation between customers', async () => {
    await setActor(db, 'authenticated', IDS.customerB);
    const visible = await db.query<{ customer_id: string }>(
      `select customer_id from public.bookings`,
    );
    expect(visible.rows.every((r) => r.customer_id === IDS.customerB)).toBe(true);
  });
});
