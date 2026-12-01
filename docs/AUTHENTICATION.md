# Authentication Architecture

## Clients

| Module | Runtime | Use |
| --- | --- | --- |
| `src/lib/supabase/client.ts` | Browser | Cookie-backed browser client (`@supabase/ssr`) |
| `src/lib/supabase/server.ts` | Server only | Request-scoped client using Next.js `cookies()` |
| `src/lib/supabase/admin.ts` | Server only | Service-role client, guarded by `server-only` |
| `src/lib/supabase/middleware.ts` | Middleware | Session refresh with request/response cookies |

`src/lib/supabase.ts` remains as a compatibility re-export of the browser client
for existing UI code. It never re-exports the admin client.

## Request lifecycle

1. `src/middleware.ts` calls `updateSession()`.
2. `updateSession()` uses `supabase.auth.getUser()` to validate the access token
   and refresh cookies when needed.
3. Anonymous visitors to `/account`, `/admin` or `/staff` are redirected to
   `/auth/login?next=...`.
4. The route's server layout calls `requireUser()` / `requireRole()`. This is the
   authoritative guard and re-checks the profile in Postgres under RLS.
5. Client data reads continue to use the browser client; RLS isolates rows by
   `auth.uid()`.

Middleware is a UX optimization, not the security boundary.

## Routes

| Route | Type | Behavior |
| --- | --- | --- |
| `/auth/login` | Page | Email/password form → `POST /api/auth/login` |
| `/auth/signup` | Page | Customer/provider intent → `POST /api/auth/signup` |
| `/auth/forgot-password` | Page | `POST /api/auth/forgot-password` |
| `/auth/reset-password` | Page | `POST /api/auth/reset-password` (requires recovery session) |
| `/auth/verify-email` | Page | Resend verification via `POST /api/auth/resend-verification` |
| `/auth/callback` | Route handler | Exchanges PKCE `code` or verifies `token_hash` OTP links |
| `/account` | Protected page | Customer account, addresses, verification state |
| `/staff/dashboard` | Protected page | Requires `staff` or `admin` |
| `/admin/dashboard` | Protected page | Requires `admin` |

API handlers:

- `POST /api/auth/login` — validates input, signs in, checks profile status,
  chooses the redirect from the **actual** role, sets cookies.
- `POST /api/auth/signup` — always creates a `customer`; stores
  `account_intent`/`provider_kind` as onboarding metadata only.
- `POST /api/auth/logout` — clears the Supabase session.
- `POST /api/auth/forgot-password` — generic response to avoid account
  enumeration.
- `POST /api/auth/reset-password` — updates the password and revokes other
  sessions.
- `POST /api/auth/resend-verification` — resends the signup verification email.

All handlers apply in-process rate limits and return `Cache-Control: no-store`.

## Role model

Existing roles are `customer`, `staff`, `admin`. Phase 2 does not invent a new
provider role. Account identity and provider permissions are separate:

- Signup always provisions `customer`.
- Provider interest is metadata for future onboarding.
- `staff` (provider dashboard access) and `admin` are granted only through the
  audited `admin_set_user_role` RPC by an active administrator.
- Administrators cannot change their own role.
- Suspended accounts lose dashboards and administrative authority.

## Email verification and password reset

- Signup passes `emailRedirectTo = ${NEXT_PUBLIC_SITE_URL}/auth/callback?next=/account`.
- Password reset passes `next=/auth/reset-password`.
- The callback validates the `next` target with `sanitizeRedirectPath()` (same
  origin, absolute path only) to prevent open redirects.
- Links can arrive as PKCE `code` or `token_hash` + `type`; both are handled.
- Supabase Auth email templates and redirect allow-lists must be configured per
  environment (see `docs/ENVIRONMENT.md`).

## Session refresh and expiry

Middleware refreshes cookies on matched requests. `getUser()` is used for
authorization (not `getSession()`), so an expired or revoked token results in an
anonymous request. Protected pages then redirect to login. Password reset
revokes other refresh tokens.

## Rate limiting

`src/lib/security/rate-limit.ts` is a fixed-window, in-process limiter keyed by
forwarded client IP. It is intentionally basic:

- best-effort per server instance (not a global distributed limiter);
- Supabase Auth also enforces its own email/IP limits;
- replace with a shared store (Upstash/Redis) or platform WAF rule before high
  traffic launch.

Limits: login 10/min, signup 5/10 min, forgot/reset 5/10 min, resend 3/10 min.

## Tests

- `tests/auth/routes.test.ts` mocks Supabase and verifies validation, role-based
  redirects, inactive-account denial, provider-intent metadata, reset/logout
  behavior and rate limiting.
- `tests/auth/guards.test.ts` verifies server guards redirect anonymous,
  inactive, customer and staff callers away from privileged areas.
- RLS behavior is covered by `tests/db/rls.test.ts`.

## Verification still blocked

No live Supabase project or email provider was available. As a result, actual
delivery of verification/reset emails, Supabase-hosted token exchange and remote
session refresh were not executed end to end. Route logic is unit-tested with
mocks; staging must perform the live verification before production.
