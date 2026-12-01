# Barb Spa

Barb Spa is a Next.js + Supabase application for discovering barbers and spas.
Phase 1 produced the product/architecture documentation; Phase 2 establishes the
security and authentication foundation required before marketplace features are
built.

> **Phase 2 status:** security foundation implemented. Marketplace discovery,
> booking transactions, and payments are intentionally **not** part of this
> phase.

## What exists today

- Discover landing page (preserved visual identity and responsive layout).
- Progressive booking interaction at `/book` — still a **prototype**: it stores
  a local booking slip and does not create production bookings or payments.
- Supabase SSR authentication: registration, email verification links, login,
  logout, password reset, callback handling and session refresh.
- Protected customer (`/account`), provider (`/staff/dashboard`) and
  administrator (`/admin/dashboard`) areas with server-side role guards.
- Row Level Security hardened in versioned migrations, including a fix for the
  `profiles.role` privilege-escalation vulnerability.
- Health endpoint (`/api/health`), security headers/CSP, structured logging,
  error-monitoring scaffolding and basic auth rate limiting.
- Vitest + React Testing Library tests, including real Postgres RLS tests via
  PGlite, plus ESLint, Prettier and GitHub Actions CI.

## Tech stack

- Next.js 16 (App Router, Turbopack)
- React 19, TypeScript, Tailwind CSS, GSAP, Lucide
- Supabase Auth + Postgres, `@supabase/ssr`
- Vitest, React Testing Library, PGlite
- ESLint 9 (flat config), Prettier, GitHub Actions

## Quick start

```bash
npm install
cp .env.local.example .env.local   # then fill in real values
npm run dev
```

Open `http://localhost:3000`.

Without Supabase credentials the UI loads in a safe unconfigured state: auth
forms are disabled instead of using a demo bypass.

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm start` | Run the production build |
| `npm run lint` | ESLint (flat config) |
| `npm run typecheck` | Generate route types and run `tsc --noEmit` |
| `npm test` | All Vitest suites (unit, app, auth, RLS) |
| `npm run test:db` | Postgres RLS/security tests via PGlite |
| `npm run secrets:check` | Secret/environment tracking scan |
| `npm run bundles:check` | Verify no service-role material in client bundles (run after build) |
| `npm run format` / `format:check` | Prettier |
| `npm run types:generate` | Regenerate DB types when Supabase CLI is linked |

## Project layout

```
src/app/                 App Router routes, auth API handlers, health endpoint
src/components/          Landing/Discover UI and shared components
src/lib/supabase/        Browser, server, admin and middleware clients
src/lib/auth-server.ts   Server-side authentication/authorization guards
src/lib/security/        Rate limiting
src/middleware.ts        Session refresh + anonymous redirects
src/types/database.ts    Hand-maintained DB types (generation blocked locally)
supabase/migrations/     Versioned Phase 2 migrations
tests/                   RLS, security, auth-route and app tests
scripts/                 Secret scan and client-bundle checks
docs/                    Environment, database, auth, security, CI, observability
```

## Security model in one paragraph

Postgres RLS is the final authority. `profiles.role`, `profiles.status` and
administrative fields are not writable by account owners: table privileges are
limited to `full_name`, `phone` and `avatar_url`, and a trigger blocks privileged
field changes even if a grant regresses. Privileged role changes go through the
audited `admin_set_user_role` RPC, which requires an active administrator and
writes to `admin_activity_logs`. Server layouts re-check roles on every request;
middleware only refreshes sessions and provides an early redirect. New signups
are always `customer`, and provider intent is onboarding metadata only.

## Documentation

- [Environment setup](docs/ENVIRONMENT.md)
- [Database migrations and RLS](docs/DATABASE.md)
- [Authentication architecture](docs/AUTHENTICATION.md)
- [Security architecture decision record](docs/SECURITY.md)
- [CI and verification](docs/CI.md)
- [Observability](docs/OBSERVABILITY.md)
- [Contributing](CONTRIBUTING.md)

## Required external access still missing

The local workspace has no Supabase project credentials, no Supabase CLI login
and no running Docker daemon. As a result:

- Official `supabase gen types` generation could not run; `src/types/database.ts`
  is hand-maintained from migrations.
- Live email verification, password reset delivery and remote RLS validation
  could not be exercised against a real Supabase project.
- Staging/production Supabase projects and Vercel environment separation still
  need to be provisioned by an owner with access.

See [docs/ENVIRONMENT.md](docs/ENVIRONMENT.md) for the exact checklist.
