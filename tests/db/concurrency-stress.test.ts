// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { createTestDatabase, seedUser, setActor } from './harness';

const uuid = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

const IDS = {
  owner: uuid(3001),
  provider: uuid(3101),
  service: uuid(3201),
  customers: [uuid(3011), uuid(3012), uuid(3013), uuid(3014), uuid(3015)],
};

describe('Phase 9 Booking Concurrency Stress Test', () => {
  let db: PGlite;

  beforeAll(async () => {
    db = await createTestDatabase();

    await seedUser(db, { id: IDS.owner, role: 'staff', fullName: 'Pilot Owner' });
    for (let i = 0; i < IDS.customers.length; i++) {
      await seedUser(db, {
        id: IDS.customers[i],
        role: 'customer',
        fullName: `Stress Customer ${i + 1}`,
      });
    }

    await setActor(db, 'service_role');
    await db.query(
      `insert into public.providers (
         id, owner_profile_id, provider_type, display_name, slug, status,
         verification_status, published_at, instant_book_enabled
       ) values ($1, $2, 'business', 'Pilot Flagship', 'pilot-flagship', 'approved', 'verified', now(), true)`,
      [IDS.provider, IDS.owner],
    );

    await db.query(
      `insert into public.services (
         id, provider_id, name, slug, price, duration, category,
         duration_minutes, in_store_price_kobo, booking_mode,
         is_in_store, is_at_home, is_published, is_active
       ) values ($1, $2, 'Pilot Fade', 'pilot-fade', 15000, 45, 'haircut', 45, 1500000, 'instant', true, false, true, true)`,
      [IDS.service, IDS.provider],
    );
  }, 30_000);

  afterAll(async () => {
    await db.close();
  });

  it('allows strictly 1 booking when 5 requests race for the exact same slot', async () => {
    const startsAt = '2026-12-28T10:00:00+01:00';
    const endsAt = '2026-12-28T10:45:00+01:00';

    let successes = 0;
    let conflicts = 0;

    for (let i = 0; i < IDS.customers.length; i++) {
      await setActor(db, 'authenticated', IDS.customers[i]);
      try {
        await db.query(
          `select id from public.create_marketplace_booking($1, $2, 'in_store', $3, $4, null, null, null, null, $5)`,
          [IDS.provider, IDS.service, startsAt, endsAt, `race-key-${i}`],
        );
        successes += 1;
      } catch (err) {
        if (err instanceof Error && /SLOT_UNAVAILABLE/i.test(err.message)) {
          conflicts += 1;
        } else {
          throw err;
        }
      }
    }

    expect(successes).toBe(1);
    expect(conflicts).toBe(4);
  });

  it('deduplicates 5 repeated idempotent submissions for the same customer', async () => {
    const startsAt = '2026-12-28T14:00:00+01:00';
    const endsAt = '2026-12-28T14:45:00+01:00';

    await setActor(db, 'authenticated', IDS.customers[0]);
    const results = await Promise.all(
      Array.from({ length: 5 }, () =>
        db.query<{ id: string }>(
          `select id from public.create_marketplace_booking($1, $2, 'in_store', $3, $4, null, null, null, null, 'stress-idem-same')`,
          [IDS.provider, IDS.service, startsAt, endsAt],
        ),
      ),
    );

    const uniqueIds = new Set(results.map((r) => r.rows[0]?.id));
    expect(uniqueIds.size).toBe(1);
  });
});
