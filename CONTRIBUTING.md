# Contributing to Barb Spa

## Ground rules

1. **Never commit secrets.** `.env.local` and other environment files are
   gitignored. Use `.env.local.example` for documentation only.
2. **Do not weaken authorization.** Server guards and Postgres RLS are the
   security boundary; UI hiding is not.
3. **Do not let clients choose roles.** New accounts are always `customer`.
   Privileged role changes use `admin_set_user_role`.
4. **Keep migrations additive and versioned.** Do not edit an applied migration.
   Add a new timestamped file in `supabase/migrations/`.
5. **Do not build Phase 3 features** (marketplace discovery, booking
   transactions, payments) in this phase.

## Local setup

```bash
npm install
cp .env.local.example .env.local
npm run dev
```

See [docs/ENVIRONMENT.md](docs/ENVIRONMENT.md) for the full environment matrix.

## Before opening a pull request

Run the same checks as CI:

```bash
npm run secrets:check
npm run typecheck
npm run lint
npm test
npm run build
npm run bundles:check
```

Optional formatting:

```bash
npm run format
```

## Adding a database migration

1. Create `supabase/migrations/<timestamp>_<description>.sql`.
2. Use `if not exists` / `create or replace` where it is safe to re-run.
3. Never delete existing rows or columns in a security hardening migration
   without an explicit approval and backup plan.
4. Update `src/types/database.ts` if the schema changes.
5. Add or extend a test in `tests/db/` so the policy is exercised as anonymous,
   customer, staff and administrator roles.
6. Test locally with `npm run test:db` before applying to any shared project.

Do not apply migrations to production without approval. See
[docs/DATABASE.md](docs/DATABASE.md).

## Auth changes

- Browser auth helpers live in `src/lib/auth.ts` and call route handlers in
  `src/app/api/auth/*`.
- Server authorization lives in `src/lib/auth-server.ts`.
- Session refresh lives in `src/middleware.ts` and
  `src/lib/supabase/middleware.ts`.
- Never import `src/lib/supabase/admin.ts` from a client component; it is
  guarded by `server-only`.

## Tests

- RLS and privilege-escalation tests: `tests/db/rls.test.ts`
- Auth route validation/behavior: `tests/auth/`
- Secret and redirect safety: `tests/security/`
- Landing/routing preservation: `tests/app/`
- Validation and rate limiting: `tests/validation/`, `tests/security/`

Run a single file with:

```bash
npx vitest run tests/db/rls.test.ts
```

## Commit guidance

Use focused commits (for example: migrations, SSR auth, hardening, tests, docs).
Do not rewrite shared history or force-push without approval.
