// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { createTestDatabase, seedUser, setActor } from './harness';

const uuid = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

const IDS = {
  customerA: uuid(2001),
  customerB: uuid(2002),
  ownerA: uuid(2003),
  admin: uuid(2004),
  providerA: uuid(2101),
  serviceA: uuid(2201),
};

describe('Phase 8 Verified Reviews, Rating Aggregates & Favourites RLS', () => {
  let db: PGlite;
  let heldBookingId: string;
  let completedBookingId: string;

  beforeAll(async () => {
    db = await createTestDatabase();

    await seedUser(db, { id: IDS.customerA, role: 'customer', fullName: 'Customer A' });
    await seedUser(db, { id: IDS.customerB, role: 'customer', fullName: 'Customer B' });
    await seedUser(db, { id: IDS.ownerA, role: 'staff', fullName: 'Owner A' });
    await seedUser(db, { id: IDS.admin, role: 'admin', fullName: 'Admin' });

    await setActor(db, 'service_role');
    await db.query(
      `insert into public.providers (
         id, owner_profile_id, provider_type, display_name, slug, status,
         verification_status, published_at, instant_book_enabled
       ) values ($1, $2, 'business', 'Surulere Cuts', 'surulere-cuts', 'approved', 'verified', now(), true)`,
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
       ) values ($1, $2, 'Classic Fade', 'classic-fade', 10000, 30, 'haircut', 30, 1000000, 'instant', true, false, true, true)`,
      [IDS.serviceA, IDS.providerA],
    );

    await setActor(db, 'authenticated', IDS.customerA);
    const held = await db.query<{ id: string }>(
      `select id from public.create_marketplace_booking($1, $2, 'in_store', '2026-12-25T10:00:00+01:00', '2026-12-25T10:30:00+01:00', null, null, null, null, 'rev-held-1')`,
      [IDS.providerA, IDS.serviceA],
    );
    heldBookingId = held.rows[0].id;

    const comp = await db.query<{ id: string }>(
      `select id from public.create_marketplace_booking($1, $2, 'in_store', '2026-12-25T12:00:00+01:00', '2026-12-25T12:30:00+01:00', null, null, null, null, 'rev-comp-1')`,
      [IDS.providerA, IDS.serviceA],
    );
    completedBookingId = comp.rows[0].id;

    await setActor(db, 'service_role');
    await db.query(`update public.bookings set status = 'completed' where id = $1`, [
      completedBookingId,
    ]);
  }, 30_000);

  afterAll(async () => {
    await db.close();
  });

  it('rejects reviews for incomplete bookings and other customers', async () => {
    await setActor(db, 'authenticated', IDS.customerA);
    await expect(
      db.query(`select * from public.submit_verified_review($1, 5, 'Early!')`, [
        heldBookingId,
      ]),
    ).rejects.toThrow(/BOOKING_NOT_COMPLETED/i);

    await setActor(db, 'authenticated', IDS.customerB);
    await expect(
      db.query(`select * from public.submit_verified_review($1, 5, 'Not mine!')`, [
        completedBookingId,
      ]),
    ).rejects.toThrow(/FORBIDDEN/i);
  });

  it('aggregates published reviews onto provider and rejects duplicate booking reviews', async () => {
    await setActor(db, 'authenticated', IDS.customerA);
    const review = await db.query<{ id: string; rating: number }>(
      `select id, rating from public.submit_verified_review($1, 5, 'Cleanest fade in Lagos')`,
      [completedBookingId],
    );
    expect(review.rows[0]?.rating).toBe(5);

    // Duplicate review on same booking fails
    await expect(
      db.query(`select * from public.submit_verified_review($1, 4, 'Again')`, [
        completedBookingId,
      ]),
    ).rejects.toThrow();

    const provider = await db.query<{ rating_avg: string; rating_count: number }>(
      `select rating_avg::text, rating_count from public.providers where id = $1`,
      [IDS.providerA],
    );
    expect(Number(provider.rows[0]?.rating_avg)).toBe(5);
    expect(provider.rows[0]?.rating_count).toBe(1);

    // Hiding the review recomputes aggregate back to 0
    await setActor(db, 'authenticated', IDS.admin);
    await db.query(
      `update public.reviews set moderation_status = 'hidden' where id = $1`,
      [review.rows[0].id],
    );

    const afterHide = await db.query<{ rating_avg: string; rating_count: number }>(
      `select rating_avg::text, rating_count from public.providers where id = $1`,
      [IDS.providerA],
    );
    expect(Number(afterHide.rows[0]?.rating_avg)).toBe(0);
    expect(afterHide.rows[0]?.rating_count).toBe(0);
  });

  it('isolates favourites between customers', async () => {
    await setActor(db, 'authenticated', IDS.customerA);
    await db.query(
      `insert into public.favourites (customer_id, provider_id) values ($1, $2)`,
      [IDS.customerA, IDS.providerA],
    );

    await setActor(db, 'authenticated', IDS.customerB);
    const favsB = await db.query(`select id from public.favourites`);
    expect(favsB.rows).toHaveLength(0);
  });
});
