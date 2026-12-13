// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { createTestDatabase, seedUser, setActor } from './harness';

const uuid = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

const IDS = {
  customer: uuid(101),
  ownerA: uuid(102),
  staffA: uuid(103),
  ownerB: uuid(104),
  admin: uuid(105),
  providerPublished: uuid(201),
  providerDraft: uuid(202),
  providerSuspended: uuid(203),
};

describe('Phase 3 Supply & Discovery Postgres RLS', () => {
  let db: PGlite;

  beforeAll(async () => {
    db = await createTestDatabase();

    await seedUser(db, { id: IDS.customer, role: 'customer', fullName: 'Adaeze' });
    await seedUser(db, { id: IDS.ownerA, role: 'staff', fullName: 'Tunde Owner' });
    await seedUser(db, { id: IDS.staffA, role: 'staff', fullName: 'Chidi Staff' });
    await seedUser(db, { id: IDS.ownerB, role: 'staff', fullName: 'Zainab Owner' });
    await seedUser(db, { id: IDS.admin, role: 'admin', fullName: 'Platform Admin' });

    await setActor(db, 'service_role');

    const catRes = await db.query<{ id: string }>(
      `select id from public.service_categories where slug = 'barbershops-barbers' limit 1`,
    );
    const categoryId = catRes.rows[0]?.id;
    expect(categoryId).toBeTruthy();

    // 1. Published & approved provider
    await db.query(
      `insert into public.providers (
         id, owner_profile_id, provider_type, display_name, slug, status,
         verification_status, published_at, instant_book_enabled, at_home_enabled
       ) values ($1, $2, 'business', 'Lekki Sharp Studio', 'lekki-sharp-studio', 'approved', 'verified', now(), true, true)`,
      [IDS.providerPublished, IDS.ownerA],
    );

    await db.query(
      `insert into public.provider_members (provider_id, profile_id, role)
       values ($1, $2, 'owner'), ($1, $3, 'staff')`,
      [IDS.providerPublished, IDS.ownerA, IDS.staffA],
    );

    await db.query(
      `insert into public.provider_locations (provider_id, name, address_line, area, city, is_primary, is_active)
       values ($1, 'Admiralty Flagship', '12 Admiralty Way', 'Lekki Phase 1', 'Lagos', true, true)`,
      [IDS.providerPublished],
    );

    await db.query(
      `insert into public.provider_service_areas (provider_id, city, area, travel_fee_kobo, is_active)
       values ($1, 'Lagos', 'Victoria Island', 300000, true)`,
      [IDS.providerPublished],
    );

    await db.query(
      `insert into public.provider_verifications (provider_id, verification_type, status, document_type, document_storage_path)
       values ($1, 'business', 'approved', 'CAC', 'verifications/cac-lekki-sharp.pdf')`,
      [IDS.providerPublished],
    );

    await db.query(
      `insert into public.services (
         provider_id, category_id, name, slug, price, duration, category,
         duration_minutes, in_store_price_kobo, at_home_price_kobo,
         is_in_store, is_at_home, is_published, is_active
       ) values
         ($1, $2, 'Executive Fade', 'executive-fade', 15000, 45, 'haircut', 45, 1500000, 2500000, true, true, true, true),
         ($1, $2, 'Secret Draft Cut', 'secret-draft-cut', 12000, 30, 'haircut', 30, 1200000, null, true, false, false, true)`,
      [IDS.providerPublished, categoryId],
    );

    await db.query(
      `insert into public.portfolio_media (provider_id, public_url, caption, moderation_status, is_cover)
       values
         ($1, 'https://example.com/approved.jpg', 'Approved Cut', 'approved', true),
         ($1, 'https://example.com/pending.jpg', 'Pending Moderation', 'pending', false)`,
      [IDS.providerPublished],
    );

    // 2. Draft (unpublished) provider owned by ownerB
    await db.query(
      `insert into public.providers (
         id, owner_profile_id, provider_type, display_name, slug, status, published_at
       ) values ($1, $2, 'independent', 'Ikeja Draft Studio', 'ikeja-draft-studio', 'draft', null)`,
      [IDS.providerDraft, IDS.ownerB],
    );

    await db.query(
      `insert into public.provider_members (provider_id, profile_id, role)
       values ($1, $2, 'owner')`,
      [IDS.providerDraft, IDS.ownerB],
    );

    await db.query(
      `insert into public.provider_verifications (provider_id, verification_type, status, document_type, document_storage_path)
       values ($1, 'identity', 'pending', 'NIN', 'verifications/nin-owner-b.pdf')`,
      [IDS.providerDraft],
    );

    // 3. Suspended provider (even if published_at is non-null, status != 'approved' must hide it)
    await db.query(
      `insert into public.providers (
         id, owner_profile_id, provider_type, display_name, slug, status, published_at
       ) values ($1, $2, 'business', 'Suspended Salon', 'suspended-salon', 'suspended', now())`,
      [IDS.providerSuspended, IDS.ownerB],
    );
  }, 30_000);

  afterAll(async () => {
    await db.close();
  });

  it('allows anonymous visitors to read active categories and Lagos areas', async () => {
    await setActor(db, 'anon');
    const cats = await db.query<{ slug: string }>(
      'select slug from public.service_categories order by sort_order',
    );
    const areas = await db.query<{ slug: string }>(
      'select slug from public.marketplace_areas order by sort_order',
    );

    expect(cats.rows.map((r) => r.slug)).toContain('barbershops-barbers');
    expect(areas.rows.map((r) => r.slug)).toContain('lagos-lekki-phase-1');
  });

  it('exposes only approved & published providers and approved portfolio media to anon', async () => {
    await setActor(db, 'anon');

    const providers = await db.query<{ slug: string }>(
      'select slug from public.providers',
    );
    expect(providers.rows.map((r) => r.slug)).toEqual(['lekki-sharp-studio']);

    const services = await db.query<{ name: string }>(
      'select name from public.services where provider_id is not null',
    );
    expect(services.rows.map((r) => r.name)).toEqual(['Executive Fade']);

    const media = await db.query<{ caption: string }>(
      'select caption from public.portfolio_media',
    );
    expect(media.rows.map((r) => r.caption)).toEqual(['Approved Cut']);
  });

  it('keeps provider_verifications completely invisible to anon and customers', async () => {
    await setActor(db, 'anon');
    await expect(
      db.query('select id from public.provider_verifications'),
    ).rejects.toThrow(/permission denied/i);

    await setActor(db, 'authenticated', IDS.customer);
    const custDocs = await db.query('select id from public.provider_verifications');
    expect(custDocs.rows).toHaveLength(0);
  });

  it('isolates unpublished data and verifications between different providers', async () => {
    await setActor(db, 'authenticated', IDS.ownerA);

    const visibleProviders = await db.query<{ slug: string }>(
      'select slug from public.providers order by slug',
    );
    expect(visibleProviders.rows.map((r) => r.slug)).toEqual(['lekki-sharp-studio']);

    const docsForA = await db.query<{ provider_id: string }>(
      'select provider_id from public.provider_verifications',
    );
    expect(docsForA.rows.map((r) => r.provider_id)).toEqual([IDS.providerPublished]);

    // ownerA cannot mutate ownerB's draft provider
    const updateB = await db.query(
      `update public.providers set display_name = 'Hijacked' where id = $1 returning id`,
      [IDS.providerDraft],
    );
    expect(updateB.rows).toHaveLength(0);
  });

  it('allows platform admins to inspect all providers and verifications', async () => {
    await setActor(db, 'authenticated', IDS.admin);
    const allProviders = await db.query('select id from public.providers');
    const allVerifications = await db.query('select id from public.provider_verifications');

    expect(allProviders.rows).toHaveLength(3);
    expect(allVerifications.rows).toHaveLength(2);
  });
});
