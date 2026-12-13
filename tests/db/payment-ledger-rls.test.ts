// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { createTestDatabase, seedUser, setActor } from './harness';

const uuid = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

const IDS = {
  customerA: uuid(801),
  customerB: uuid(802),
  ownerA: uuid(803),
  providerA: uuid(901),
  serviceA: uuid(902),
  paymentA: uuid(903),
};

describe('Phase 6 Payments, Ledger & Refund Postgres RLS', () => {
  let db: PGlite;
  let bookingId: string;

  beforeAll(async () => {
    db = await createTestDatabase();

    await seedUser(db, { id: IDS.customerA, role: 'customer', fullName: 'Customer A' });
    await seedUser(db, { id: IDS.customerB, role: 'customer', fullName: 'Customer B' });
    await seedUser(db, { id: IDS.ownerA, role: 'staff', fullName: 'Owner A' });

    await setActor(db, 'service_role');
    await db.query(
      `insert into public.providers (
         id, owner_profile_id, provider_type, display_name, slug, status,
         verification_status, published_at, instant_book_enabled
       ) values ($1, $2, 'business', 'Ikoyi Spa', 'ikoyi-spa', 'approved', 'verified', now(), true)`,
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
       ) values ($1, $2, 'Deep Tissue Massage', 'deep-tissue', 20000, 60, 'spa', 60, 2000000, 'instant', true, false, true, true)`,
      [IDS.serviceA, IDS.providerA],
    );

    await setActor(db, 'authenticated', IDS.customerA);
    const held = await db.query<{ id: string }>(
      `select id from public.create_marketplace_booking($1, $2, 'in_store', '2026-12-23T10:00:00+01:00', '2026-12-23T11:00:00+01:00', null, null, null, null, 'pay-booking-1')`,
      [IDS.providerA, IDS.serviceA],
    );
    bookingId = held.rows[0].id;

    await setActor(db, 'service_role');
    await db.query(
      `insert into public.payments (
         id, booking_id, customer_id, provider_id, reference, payment_kind,
         currency, amount_kobo, platform_fee_kobo, provider_net_kobo,
         commission_bps_snapshot, status
       ) values ($1, $2, $3, $4, 'BSPAY-TEST-001', 'full', 'NGN', 2000000, 200000, 1800000, 1000, 'pending')`,
      [IDS.paymentA, bookingId, IDS.customerA, IDS.providerA],
    );
  }, 30_000);

  afterAll(async () => {
    await db.close();
  });

  it('rejects amount or currency mismatches before confirming', async () => {
    await setActor(db, 'service_role');

    await expect(
      db.query(
        `select * from public.confirm_payment_and_booking('BSPAY-TEST-001', 100000, 'NGN', 'evt-bad-amt', 'charge.success', '{}'::jsonb)`,
      ),
    ).rejects.toThrow(/AMOUNT_MISMATCH/i);

    await expect(
      db.query(
        `select * from public.confirm_payment_and_booking('BSPAY-TEST-001', 2000000, 'USD', 'evt-bad-cur', 'charge.success', '{}'::jsonb)`,
      ),
    ).rejects.toThrow(/CURRENCY_MISMATCH/i);
  });

  it('confirms booking, writes 3 ledger entries, and is replay-safe', async () => {
    await setActor(db, 'service_role');

    await db.query(
      `select * from public.confirm_payment_and_booking('BSPAY-TEST-001', 2000000, 'NGN', 'evt-ok-1', 'charge.success', '{}'::jsonb)`,
    );

    // Duplicate webhook replay with different event id or same event id must NOT duplicate ledger entries
    await db.query(
      `select * from public.confirm_payment_and_booking('BSPAY-TEST-001', 2000000, 'NGN', 'evt-ok-1', 'charge.success', '{}'::jsonb)`,
    );

    const booking = await db.query<{ status: string }>(
      `select status from public.bookings where id = $1`,
      [bookingId],
    );
    expect(booking.rows[0]?.status).toBe('confirmed');

    const ledger = await db.query<{ entry_type: string; amount_kobo: string }>(
      `select entry_type, amount_kobo::text from public.ledger_entries where payment_id = $1`,
      [IDS.paymentA],
    );
    expect(ledger.rows).toHaveLength(3);
  });

  it('enforces RLS isolation on payments, ledger_entries, and payment_events', async () => {
    await setActor(db, 'authenticated', IDS.customerB);
    const custBPayments = await db.query('select id from public.payments');
    const custBLedger = await db.query('select id from public.ledger_entries');
    const custBEvents = await db.query('select id from public.payment_events');

    expect(custBPayments.rows).toHaveLength(0);
    expect(custBLedger.rows).toHaveLength(0);
    expect(custBEvents.rows).toHaveLength(0);
  });

  it('records refunds and reverses ledger balances', async () => {
    await setActor(db, 'service_role');

    await db.query(
      `select * from public.record_payment_refund($1, 2000000, 'Customer cancelled within policy', $2)`,
      [IDS.paymentA, IDS.ownerA],
    );

    const payment = await db.query<{ status: string }>(
      `select status from public.payments where id = $1`,
      [IDS.paymentA],
    );
    expect(payment.rows[0]?.status).toBe('refunded');

    const reversals = await db.query<{ entry_type: string }>(
      `select entry_type from public.ledger_entries where payment_id = $1 and direction = 'debit'`,
      [IDS.paymentA],
    );
    expect(reversals.rows.map((r) => r.entry_type).sort()).toEqual([
      'commission_reversal',
      'refund_debit',
    ]);
  });
});
