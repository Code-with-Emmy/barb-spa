// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import {
  createTestDatabase,
  ids,
  seedUser,
  selectAsPostgres,
  setActor,
} from './harness';

let db: PGlite;

async function seedFixtures() {
  await seedUser(db, {
    id: ids.customerA,
    email: 'customer-a@example.test',
    fullName: 'Customer A',
  });
  await seedUser(db, {
    id: ids.customerB,
    email: 'customer-b@example.test',
    fullName: 'Customer B',
  });
  await seedUser(db, {
    id: ids.staffA,
    email: 'staff-a@example.test',
    fullName: 'Staff A',
    role: 'staff',
  });
  await seedUser(db, {
    id: ids.staffB,
    email: 'staff-b@example.test',
    fullName: 'Staff B',
    role: 'staff',
  });
  await seedUser(db, {
    id: ids.admin,
    email: 'admin@example.test',
    fullName: 'Admin',
    role: 'admin',
  });

  await setActor(db, 'postgres');
  await db.query(
    `insert into public.barbers (id, profile_id, name, bio, is_active)
     values ($1, $2, 'Barber A', 'Bio A', true),
            ($3, $4, 'Barber B', 'Bio B', true),
            ($5, null, 'Hidden Barber', 'Inactive', false)`,
    [
      ids.barberA,
      ids.staffA,
      ids.barberB,
      ids.staffB,
      '66666666-6666-4666-8666-666666666666',
    ],
  );
  await db.query(
    `insert into public.services (name, price, duration, category, is_active)
     values ('Signature Cut', 25.00, 45, 'haircut', true),
            ('Retired Treatment', 40.00, 60, 'spa', false)`,
  );
  await db.query(
    `insert into public.appointments
       (id, customer_id, barber_id, appointment_date, appointment_time, status)
     values ($1, $2, $3, '2026-12-01', '10:00', 'pending'),
            ($4, $5, $6, '2026-12-02', '11:00', 'pending')`,
    [
      ids.appointmentA,
      ids.customerA,
      ids.barberA,
      ids.appointmentB,
      ids.customerB,
      ids.barberB,
    ],
  );
  await db.query(
    `insert into public.customer_addresses
       (id, customer_id, label, address_line, city, state)
     values ($1, $2, 'Home', '1 A Street', 'Lagos', 'Lagos'),
            ($3, $4, 'Home', '2 B Street', 'Lagos', 'Lagos')`,
    [ids.addressA, ids.customerA, ids.addressB, ids.customerB],
  );
}

beforeEach(async () => {
  db = await createTestDatabase();
  await seedFixtures();
}, 30_000);

afterEach(async () => {
  await db.close();
});

describe('migrations and identity provisioning', () => {
  it('applies every migration and provisions a customer profile on signup', async () => {
    const profiles = await selectAsPostgres<{ role: string; status: string }>(
      db,
      'select role, status from public.profiles where id = $1',
      [ids.customerA],
    );
    expect(profiles).toEqual([{ role: 'customer', status: 'active' }]);

    const customerProfiles = await selectAsPostgres<{ profile_id: string }>(
      db,
      'select profile_id from public.customer_profiles where profile_id = $1',
      [ids.customerA],
    );
    expect(customerProfiles).toHaveLength(1);
  });

  it('never trusts a privileged role supplied in signup metadata', async () => {
    const metadataAdmin = '99999999-9999-4999-8999-999999999999';
    await seedUser(db, {
      id: metadataAdmin,
      metadataRole: 'admin',
    });

    const rows = await selectAsPostgres<{ role: string }>(
      db,
      'select role from public.profiles where id = $1',
      [metadataAdmin],
    );
    expect(rows[0]?.role).toBe('customer');
  });
});

describe('anonymous access', () => {
  it('cannot read private profile data', async () => {
    await setActor(db, 'anon');
    await expect(
      db.query('select id from public.profiles'),
    ).rejects.toThrow(/permission denied/i);
  });

  it('can only read active barbers', async () => {
    await setActor(db, 'anon');
    const result = await db.query<{ name: string }>(
      'select name from public.barbers order by name',
    );
    expect(result.rows.map((row) => row.name)).toEqual(['Barber A', 'Barber B']);
  });

  it('can only read active services', async () => {
    await setActor(db, 'anon');
    const result = await db.query<{ name: string }>(
      'select name from public.services order by name',
    );
    expect(result.rows.map((row) => row.name)).toEqual(['Signature Cut']);
  });

  it('cannot create appointments or customer records', async () => {
    await setActor(db, 'anon');
    await expect(
      db.query(
        `insert into public.appointments
           (customer_id, barber_id, appointment_date, appointment_time, status)
         values ($1, $2, '2026-12-03', '09:00', 'pending')`,
        [ids.customerA, ids.barberA],
      ),
    ).rejects.toThrow(/permission denied/i);

    await expect(
      db.query('select * from public.customer_addresses'),
    ).rejects.toThrow(/permission denied/i);
  });
});

describe('customer isolation and privilege escalation', () => {
  it('reads its own profile and customer profile but not another customer', async () => {
    await setActor(db, 'authenticated', ids.customerA);

    const own = await db.query<{ id: string }>(
      'select id from public.profiles',
    );
    expect(own.rows.map((row) => row.id)).toEqual([ids.customerA]);

    const ownCustomerProfile = await db.query(
      'select profile_id from public.customer_profiles',
    );
    expect(ownCustomerProfile.rows).toHaveLength(1);
  });

  it('cannot update another customer profile', async () => {
    await setActor(db, 'authenticated', ids.customerA);
    const result = await db.query(
      `update public.profiles set full_name = 'Hacked'
       where id = $1 returning id`,
      [ids.customerB],
    );
    expect(result.rows).toHaveLength(0);

    const target = await selectAsPostgres<{ full_name: string }>(
      db,
      'select full_name from public.profiles where id = $1',
      [ids.customerB],
    );
    expect(target[0]?.full_name).toBe('Customer B');
  });

  it('can update only its own allowed profile columns', async () => {
    await setActor(db, 'authenticated', ids.customerA);
    const result = await db.query(
      `update public.profiles set full_name = 'Customer A Updated'
       where id = $1 returning id`,
      [ids.customerA],
    );
    expect(result.rows).toHaveLength(1);
  });

  it('cannot escalate its own role via the update grant', async () => {
    await setActor(db, 'authenticated', ids.customerA);
    await expect(
      db.query(`update public.profiles set role = 'admin' where id = $1`, [
        ids.customerA,
      ]),
    ).rejects.toThrow(/permission denied/i);

    const role = await selectAsPostgres<{ role: string }>(
      db,
      'select role from public.profiles where id = $1',
      [ids.customerA],
    );
    expect(role[0]?.role).toBe('customer');
  });

  it('cannot modify privileged status fields', async () => {
    await setActor(db, 'authenticated', ids.customerA);
    for (const assignment of [
      { column: 'status', value: 'suspended' },
      { column: 'suspended_reason', value: 'self unblock' },
    ]) {
      await expect(
        db.query(
          `update public.profiles set ${assignment.column} = $1 where id = $2`,
          [assignment.value, ids.customerA],
        ),
      ).rejects.toThrow(/permission denied/i);
    }
  });

  it('still cannot escalate its role if a future grant mistakenly allows it', async () => {
    await setActor(db, 'postgres');
    await db.exec(
      'grant update (role) on table public.profiles to authenticated',
    );

    await setActor(db, 'authenticated', ids.customerA);
    await expect(
      db.query(`update public.profiles set role = 'admin' where id = $1`, [
        ids.customerA,
      ]),
    ).rejects.toThrow(/Only administrators may change privileged profile fields/i);
  });

  it('cannot call the administrative role assignment RPC', async () => {
    await setActor(db, 'authenticated', ids.customerA);
    await expect(
      db.query('select public.admin_set_user_role($1, $2)', [
        ids.customerA,
        'admin',
      ]),
    ).rejects.toThrow(/Not authorized/i);
  });

  it('cannot read or write another customer address', async () => {
    await setActor(db, 'authenticated', ids.customerA);

    const visible = await db.query<{ id: string }>(
      'select id from public.customer_addresses',
    );
    expect(visible.rows.map((row) => row.id)).toEqual([ids.addressA]);

    await expect(
      db.query(
        `insert into public.customer_addresses (customer_id, address_line)
         values ($1, 'Intruder Street')`,
        [ids.customerB],
      ),
    ).rejects.toThrow(/row-level security/i);
  });

  it('sees and mutates only its own appointments', async () => {
    await setActor(db, 'authenticated', ids.customerA);

    const visible = await db.query<{ id: string }>(
      'select id from public.appointments',
    );
    expect(visible.rows.map((row) => row.id)).toEqual([ids.appointmentA]);

    const otherUpdate = await db.query(
      `update public.appointments set status = 'cancelled'
       where id = $1 returning id`,
      [ids.appointmentB],
    );
    expect(otherUpdate.rows).toHaveLength(0);

    await expect(
      db.query(
        `insert into public.appointments
           (customer_id, barber_id, appointment_date, appointment_time, status)
         values ($1, $2, '2026-12-04', '09:00', 'pending')`,
        [ids.customerB, ids.barberA],
      ),
    ).rejects.toThrow(/row-level security/i);
  });

  it('cannot read administrative audit logs', async () => {
    await setActor(db, 'authenticated', ids.customerA);
    const result = await db.query('select * from public.admin_activity_logs');
    expect(result.rows).toHaveLength(0);
  });
});

describe('provider (staff) isolation', () => {
  it('can update its own barber record but not another provider record', async () => {
    await setActor(db, 'authenticated', ids.staffA);

    const own = await db.query(
      `update public.barbers set bio = 'Updated A' where id = $1 returning id`,
      [ids.barberA],
    );
    expect(own.rows).toHaveLength(1);

    const other = await db.query(
      `update public.barbers set bio = 'Stolen B' where id = $1 returning id`,
      [ids.barberB],
    );
    expect(other.rows).toHaveLength(0);
  });

  it('cannot create new provider records', async () => {
    await setActor(db, 'authenticated', ids.staffA);
    await expect(
      db.query(
        `insert into public.barbers (profile_id, name) values ($1, 'Fake Shop')`,
        [ids.staffA],
      ),
    ).rejects.toThrow(/row-level security/i);
  });

  it('sees only customers connected to its own appointments', async () => {
    await setActor(db, 'authenticated', ids.staffA);
    const visible = await db.query<{ id: string }>(
      'select id from public.profiles order by id',
    );
    // Self plus customer A (who booked with Barber A) only.
    expect(visible.rows.map((row) => row.id).sort()).toEqual(
      [ids.staffA, ids.customerA].sort(),
    );
  });

  it('can update appointments for its own barber only', async () => {
    await setActor(db, 'authenticated', ids.staffA);

    const own = await db.query(
      `update public.appointments set status = 'confirmed'
       where id = $1 returning id`,
      [ids.appointmentA],
    );
    expect(own.rows).toHaveLength(1);

    const other = await db.query(
      `update public.appointments set status = 'confirmed'
       where id = $1 returning id`,
      [ids.appointmentB],
    );
    expect(other.rows).toHaveLength(0);
  });

  it('cannot escalate its role or read audit logs', async () => {
    await setActor(db, 'authenticated', ids.staffA);
    await expect(
      db.query(`update public.profiles set role = 'admin' where id = $1`, [
        ids.staffA,
      ]),
    ).rejects.toThrow(/permission denied/i);
    await expect(
      db.query('select public.admin_set_user_role($1, $2)', [
        ids.staffA,
        'admin',
      ]),
    ).rejects.toThrow(/Not authorized/i);
  });
});

describe('administrator capabilities', () => {
  it('can read every profile and manage catalogue records', async () => {
    await setActor(db, 'authenticated', ids.admin);

    const profiles = await db.query('select id from public.profiles');
    expect(profiles.rows).toHaveLength(5);

    const update = await db.query(
      `update public.barbers set is_active = false where id = $1 returning id`,
      [ids.barberA],
    );
    expect(update.rows).toHaveLength(1);

    await expect(
      db.query(
        `insert into public.services (name, price, duration, category)
         values ('New Service', 10.00, 30, 'spa')`,
      ),
    ).resolves.toBeTruthy();
  });

  it('can read inactive services that customers cannot see', async () => {
    await setActor(db, 'authenticated', ids.admin);
    const adminServices = await db.query<{ name: string; is_active: boolean }>(
      'select name, is_active from public.services order by name',
    );
    expect(adminServices.rows.map((row) => row.name)).toEqual([
      'Retired Treatment',
      'Signature Cut',
    ]);

    await setActor(db, 'authenticated', ids.customerA);
    const customerServices = await db.query<{ name: string }>(
      'select name from public.services order by name',
    );
    expect(customerServices.rows.map((row) => row.name)).toEqual([
      'Signature Cut',
    ]);
  });

  it('assigns roles only through the audited RPC', async () => {
    await setActor(db, 'authenticated', ids.admin);
    await db.query('select public.admin_set_user_role($1, $2)', [
      ids.customerB,
      'staff',
    ]);

    const profile = await selectAsPostgres<{ role: string }>(
      db,
      'select role from public.profiles where id = $1',
      [ids.customerB],
    );
    expect(profile[0]?.role).toBe('staff');

    const audit = await selectAsPostgres<{ action: string; metadata: unknown }>(
      db,
      'select action, metadata from public.admin_activity_logs where entity_id = $1',
      [ids.customerB],
    );
    expect(audit).toHaveLength(1);
    expect(audit[0]?.action).toBe('profile.role_changed');
  });

  it('cannot change its own role', async () => {
    await setActor(db, 'authenticated', ids.admin);
    await expect(
      db.query('select public.admin_set_user_role($1, $2)', [
        ids.admin,
        'customer',
      ]),
    ).rejects.toThrow(/cannot change their own role/i);
  });

  it('cannot bypass the RPC by writing the role column directly', async () => {
    await setActor(db, 'authenticated', ids.admin);
    await expect(
      db.query(`update public.profiles set role = 'customer' where id = $1`, [
        ids.customerA,
      ]),
    ).rejects.toThrow(/permission denied/i);
  });

  it('can read but not forge audit log entries', async () => {
    await setActor(db, 'authenticated', ids.admin);
    const before = await db.query('select id from public.admin_activity_logs');
    expect(before.rows).toHaveLength(0);

    await expect(
      db.query(
        `insert into public.admin_activity_logs
           (actor_profile_id, action, entity_type)
         values ($1, 'forged', 'profile')`,
        [ids.admin],
      ),
    ).rejects.toThrow(/permission denied/i);
  });

  it('loses administrative authority when suspended', async () => {
    await setActor(db, 'service_role');
    await db.query(
      `update public.profiles set status = 'suspended', suspended_reason = 'test'
       where id = $1`,
      [ids.admin],
    );

    await setActor(db, 'authenticated', ids.admin);
    await expect(
      db.query('select public.admin_set_user_role($1, $2)', [
        ids.customerA,
        'admin',
      ]),
    ).rejects.toThrow(/Not authorized/i);
  });
});
