import { readFileSync } from 'node:fs';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';

const MIGRATIONS = [
  'supabase/migrations/20261130000100_phase2_baseline.sql',
  'supabase/migrations/20261130000200_phase2_identity_foundation.sql',
  'supabase/migrations/20261130000300_phase2_rls_hardening.sql',
  'supabase/migrations/20261213000100_phase3_supply_discovery.sql',
  'supabase/migrations/20261213000200_phase3_supply_rls.sql',
  'supabase/migrations/20261213000300_phase4_provider_onboarding.sql',
  'supabase/migrations/20261213000400_phase5_booking_engine.sql',
  'supabase/migrations/20261213000500_phase6_payments_ledger.sql',
  'supabase/migrations/20261213000600_phase7_admin_operations.sql',
  'supabase/migrations/20261213000700_phase8_customer_reviews_notifications.sql',
];

export type ActorRole = 'anon' | 'authenticated' | 'service_role' | 'postgres';

/**
 * Creates an isolated in-memory Postgres database, applies the Supabase
 * bootstrap and every Phase 2 migration exactly as they would run in a
 * Supabase project.
 */
export async function createTestDatabase(): Promise<PGlite> {
  const db = new PGlite();

  const bootstrap = readFileSync(
    path.resolve(process.cwd(), 'tests/db/bootstrap.sql'),
    'utf8',
  );
  await db.exec(bootstrap);

  for (const migration of MIGRATIONS) {
    const sql = readFileSync(path.resolve(process.cwd(), migration), 'utf8');
    await db.exec(sql);
  }

  return db;
}

/**
 * Switches the active database actor. `uid` is the authenticated user id used
 * by auth.uid(); `service_role` and `postgres` behave as trusted server-side
 * actors.
 */
export async function setActor(
  db: PGlite,
  role: ActorRole,
  uid?: string | null,
): Promise<void> {
  await db.exec('reset role');
  await db.query(
    `select set_config('request.jwt.claim.role', $1, false),
            set_config('request.jwt.claim.sub', $2, false)`,
    [role === 'postgres' ? '' : role, uid ?? ''],
  );
  if (role !== 'postgres') {
    await db.exec(`set role ${role}`);
  }
}

/**
 * Seeds an auth user through the real `on_auth_user_created` trigger, then
 * optionally promotes the generated profile using the trusted service role.
 * This proves that signup always starts as a customer.
 */
export async function seedUser(
  db: PGlite,
  input: {
    id: string;
    email?: string;
    fullName?: string;
    metadataRole?: string;
    role?: 'customer' | 'staff' | 'admin';
    status?: 'active' | 'suspended' | 'deleted';
  },
): Promise<void> {
  await setActor(db, 'postgres');
  await db.query(
    `insert into auth.users (id, email, raw_user_meta_data)
     values ($1, $2, $3::jsonb)`,
    [
      input.id,
      input.email ?? `${input.id}@example.test`,
      JSON.stringify({
        full_name: input.fullName ?? 'Test User',
        ...(input.metadataRole ? { role: input.metadataRole } : {}),
      }),
    ],
  );

  if (input.role && input.role !== 'customer') {
    await setActor(db, 'service_role');
    await db.query('update public.profiles set role = $1 where id = $2', [
      input.role,
      input.id,
    ]);
  }

  if (input.status && input.status !== 'active') {
    await setActor(db, 'service_role');
    await db.query('update public.profiles set status = $1 where id = $2', [
      input.status,
      input.id,
    ]);
  }

  await setActor(db, 'postgres');
}

/** Reads rows with an arbitrary trusted query (runs as postgres). */
export async function selectAsPostgres<T>(
  db: PGlite,
  sql: string,
  params: unknown[] = [],
): Promise<T[]> {
  await setActor(db, 'postgres');
  const result = await db.query<T>(sql, params);
  return result.rows;
}

export const ids = {
  customerA: '11111111-1111-4111-8111-111111111111',
  customerB: '22222222-2222-4222-8222-222222222222',
  staffA: '33333333-3333-4333-8333-333333333333',
  staffB: '44444444-4444-4444-8444-444444444444',
  admin: '55555555-5555-4555-8555-555555555555',
  barberA: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  barberB: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  addressA: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  addressB: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
  appointmentA: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
  appointmentB: 'ffffffff-ffff-4fff-8fff-ffffffffffff',
};
