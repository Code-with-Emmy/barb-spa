# Security Architecture Decision Record — Phase 2

**Status:** Accepted
**Date:** 2026-12-01
**Scope:** Barb Spa Phase 2 security and platform foundation

## Context

Phase 1 identified a critical privilege-escalation vulnerability: an
authenticated user could update their own `profiles.role`. The application also
relied on client-side route checks, stored the service-role client beside the
browser client, tracked `.env.local`, and had no RLS test coverage.

## Decision

Security is enforced in layers, with Postgres RLS as the final authority:

1. **Database-level authorization**
   - Column grants on `profiles` allow only `full_name`, `phone`, `avatar_url`.
   - A trigger blocks changes to `role`, `status`, `suspended_reason` unless the
     caller is an active admin or service role.
   - `admin_set_user_role` is the sole role-change path and writes an audit row.
   - Recursive policy lookups are replaced by `SECURITY DEFINER` helpers with a
     fixed `search_path` and restricted `EXECUTE` grants.
   - Every identity/marketplace table has RLS enabled with least-privilege
     policies for anon/authenticated/service_role.
2. **Server-side authorization**
   - `requireUser()` and `requireRole()` re-check the authenticated user and
     profile on every protected request.
   - Admin/staff layouts are server components; they no longer rely on
     `useEffect` client guards.
3. **Session security**
   - `@supabase/ssr` cookie-backed clients for browser/server.
   - Middleware refreshes sessions and redirects anonymous visitors.
   - `getUser()` validates tokens; `getSession()` is not trusted for authz.
4. **Secret isolation**
   - Browser, server and admin clients are separate modules.
   - The admin module imports `server-only`; the service-role key is never
     exported from a browser entry point.
   - `.env.local` was removed from Git tracking; `.gitignore` covers local env
     files; CI runs a secret scan and a post-build client-bundle scan.
5. **Input and redirect safety**
   - Zod validates all auth route payloads.
   - Post-auth redirects accept only same-origin absolute paths.
   - Auth responses avoid account enumeration.
6. **Transport and browser hardening**
   - CSP, `X-Frame-Options: DENY`, `nosniff`, strict referrer policy,
     permissions policy, COOP and HSTS (production) are set centrally in
     `next.config.js`.
7. **Monitoring and operability**
   - Structured JSON logging with recursive redaction of sensitive keys.
   - `/api/health` reports liveness without touching the database or exposing
     configuration values.
   - Error boundaries and a monitoring scaffold are in place; a provider DSN is
     optional and not configured.

## Consequences

Positive:

- Self-promotion to admin is blocked at both the privilege and trigger layers,
  with automated proof.
- Cross-tenant profile, address, appointment and provider record access is
  denied by RLS and covered by tests.
- Privileged changes are auditable.
- Service-role material cannot leak into the browser bundle through the admin
  module.

Trade-offs / limitations:

- CSP uses `'unsafe-inline'` for scripts and styles because Next.js injects
  inline bootstrap/style content without a nonce. A nonce-based CSP is a future
  hardening step.
- The rate limiter is in-process and per-instance; move to a shared store or WAF
  for global enforcement.
- The privileged-field trigger and helpers assume Supabase's `auth.uid()` /
  `auth.role()` functions, validated locally with a PGlite equivalent.
- Hand-maintained database types can drift until CLI type generation is restored.

## Historical credential exposure

`.env.local` was previously tracked. Removing it from the index does not remove
it from history. Credentials that ever appeared there must be rotated. Git
history was not rewritten because that requires owner approval and coordination.

## Production isolation

Phase 2 was executed without production credentials, without a Supabase project
link, without remote migrations, and without deployment. Local verification used
in-memory PGlite and mocked Supabase route tests only. No production data or
configuration was modified.

## Acceptance evidence

| Control | Evidence |
| --- | --- |
| Self-role escalation blocked | `tests/db/rls.test.ts`, two escalation tests |
| Privileged status fields protected | `tests/db/rls.test.ts` |
| Recursive RLS removed | SECURITY DEFINER helpers in migration 3; staff/customer isolation tests |
| Server-side authorization | `src/app/admin/dashboard/layout.tsx`, `src/app/staff/dashboard/layout.tsx`, `src/app/account/page.tsx`, `tests/auth/guards.test.ts` |
| SSR auth foundation | `src/lib/supabase/{client,server,middleware}.ts`, `src/middleware.ts`, auth routes |
| Secret handling | `tests/security/secrets.test.ts`, `scripts/check-secrets.mjs`, `scripts/check-client-bundle.mjs` |
| Security headers | Runtime verification against `next start` (CSP/HSTS/XFO/nosniff/referrer/permissions/COOP) |
| Health endpoint | Runtime `GET /api/health` → 200 JSON |
| Landing preserved | `tests/app/landing.test.ts`, unchanged Discover components/stylesheet |

See `docs/CI.md` for current verification results.
