# Database and Migrations

## Versioned migrations

Phase 2 introduces `supabase/migrations/`:

| Migration | Purpose |
| --- | --- |
| `20261130000100_phase2_baseline.sql` | Safe, additive baseline for `profiles`, `barbers`, `services`, `appointments`, `barber_availability`; status fields, indexes, `updated_at` triggers |
| `20261130000200_phase2_identity_foundation.sql` | `customer_profiles`, `customer_addresses`, `admin_activity_logs`, indexes/triggers, customer profile backfill |
| `20261130000300_phase2_rls_hardening.sql` | Removes unsafe policies, adds SECURITY DEFINER helpers, column grants, privileged-field trigger, `admin_set_user_role`, hardened RLS |

The baseline is intentionally additive (`create table if not exists`, `add
column if not exists`) so it can be applied to an existing prototype database
without deleting rows. Policies for existing tables are (re)defined in the
hardening migration so the security model has a single authoritative source.

## Privilege-escalation fix

The legacy `profiles` self-update policy allowed an authenticated user to change
their own `role`. The fix is layered:

1. `authenticated` has **no** table-level UPDATE on `profiles`; only
   `full_name`, `phone` and `avatar_url` are granted as updatable columns.
2. A `protect_profile_privileged_fields` trigger rejects changes to `role`,
   `status` or `suspended_reason` unless the caller is an active administrator
   or the service role. This protects against a future grant regression.
3. `admin_set_user_role(target_profile_id, new_role)` is the only supported
   role-change path. It requires an active admin, refuses self-role changes,
   validates the role, and writes an `admin_activity_logs` record.
4. New users are provisioned as `customer` by `handle_new_user`; the trigger
   ignores any `role` in client metadata.

## Recursive RLS removal

Policies no longer query the same table inside its own policy. `is_admin()`,
`is_staff_or_admin()`, `current_user_role()`, `is_barber_owner()` and
`staff_has_customer()` are `SECURITY DEFINER` helpers with
`set search_path = public, pg_temp` and restricted `EXECUTE` grants.

## Applying migrations

Local (requires Docker + Supabase CLI):

```bash
supabase start
supabase db reset
```

Staging/production (after approval, never from a local test run):

```bash
supabase link --project-ref <staging-ref>
supabase db push
```

Do **not** run `supabase db reset` against a remote project. Do not apply these
migrations to production from this Phase 2 workspace; no production access was
used.

## Initial administrator bootstrap

Normal signup always creates a `customer`. The first administrator must be
created by a trusted owner through the Supabase dashboard/SQL editor or a
service-role script, then subsequent changes use `admin_set_user_role`.

Example shape (run only in the intended environment, with an existing user id):

```sql
-- Trusted bootstrap only. Do not expose this through the application.
update public.profiles
set role = 'admin'
where id = '<existing-auth-user-id>';
```

Because the privileged-field trigger allows the service role implicitly when
executed from the SQL editor/service-role context, this is a deliberate
owner-only operation. Record who performed it.

## TypeScript types

`src/types/database.ts` is hand-maintained from the migrations because
`supabase gen types` could not run without project access. Once a project is
linked:

```bash
npm run types:generate > src/types/database.ts
```

Review the diff before replacing the hand-authored file.

## Testing

`npm run test:db` starts an in-memory Postgres (PGlite), creates Supabase-like
roles and `auth.uid()`/`auth.role()` helpers, applies all three migrations, and
runs `tests/db/rls.test.ts`.

The suite covers:

- anonymous, customer, staff and administrator access separately;
- self-role escalation attempt via the grant and via a simulated grant
  regression (trigger defense);
- status/suspension field protection;
- cross-customer profile/address/appointment isolation;
- provider isolation for barbers and appointments;
- admin-only catalogue management and audited role changes;
- inactive administrators losing authority.

This is a real Postgres RLS execution harness, not a mock. It is a strong local
substitute for remote testing; staging still needs a final verification before
production promotion.
