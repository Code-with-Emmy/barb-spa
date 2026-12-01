# CI and Verification

## Pipeline

`.github/workflows/ci.yml` runs on every push and pull request:

1. Checkout + Node 22 with npm cache.
2. `npm ci`.
3. `npm run secrets:check` — tracked env files, credential patterns,
   committed service-role values.
4. `npm run typecheck`.
5. `npm run lint`.
6. `npm test` — unit, app, auth, security and PGlite RLS suites.
7. `npm run build`.
8. `npm run bundles:check` — ensures no service-role material or admin module
   in `.next/static`.

Formatting is available via `npm run format` / `npm run format:check` but is not
a CI gate for Phase 2 because the legacy landing components were not formatted
with Prettier.

## Local verification results (2026-12-01)

| Check | Result |
| --- | --- |
| `npm run typecheck` | Pass |
| `npm run lint` | Pass — 0 errors, 23 pre-existing warnings (`<img>`, unused vars) |
| `npm test` | Pass — 10 files, 110 tests |
| `tests/db/rls.test.ts` | Pass — 28 RLS/security tests in real PGlite Postgres |
| `npm run build` | Pass — Next.js production build, 21 routes compiled |
| `npm run bundles:check` | Pass — no service-role material in `.next/static` |
| `npm run secrets:check` | Pass — 113 tracked/untracked non-ignored files scanned |
| Runtime headers | Pass — CSP and hardening headers present on `next start` |
| `/api/health` | Pass — `200 {"status":"ok",...}` |

### Runtime header evidence

```
Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline';
  style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
  font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob: https:;
  media-src 'self'; worker-src 'self' blob:;
  connect-src 'self' https://*.supabase.co wss://*.supabase.co;
  frame-src 'none'; frame-ancestors 'none'; object-src 'none';
  base-uri 'self'; form-action 'self'; manifest-src 'self';
  upgrade-insecure-requests
X-Frame-Options: DENY
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
Cross-Origin-Opener-Policy: same-origin
```

## Not verified in this environment

- **GitHub Actions remote run:** the workflow is committed but no push/remote
  run was performed from this workspace. Local equivalents of every step pass.
- **Live Supabase auth:** no project credentials, CLI login or Docker daemon.
  Email verification, reset delivery, token exchange and remote session refresh
  are covered by mocked route tests, not a live provider.
- **Remote RLS:** not applied to staging/production. The PGlite harness applies
  the same migrations locally.
- **Official type generation:** `supabase gen types` unavailable; types are
  hand-maintained.
- **Visual regression tooling:** not installed. Landing preservation is covered
  by build + source/asset/responsive assertions and manual review; no browser
  screenshot comparison was run.

## Reproducing locally

```bash
npm ci
npm run secrets:check
npm run typecheck
npm run lint
npm test
npm run build
npm run bundles:check
```

To verify headers and health manually:

```bash
npm run build
npm start -- -p 3123
curl -i http://localhost:3123/api/health
```
