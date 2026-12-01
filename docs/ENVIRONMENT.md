# Environment Setup

## Required variables

| Variable | Exposure | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Supabase anon key (RLS-protected) |
| `NEXT_PUBLIC_SITE_URL` | Public | Canonical origin used in email redirect links |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server only** | Trusted admin workflows; never `NEXT_PUBLIC_` |
| `SENTRY_DSN` / `NEXT_PUBLIC_SENTRY_DSN` | Optional | Error-monitoring scaffolding |

Copy `.env.local.example` to `.env.local` and fill in real values. `.env.local`
is ignored by Git and must never be committed.

## Environment matrix

| Environment | Purpose | Supabase project | Notes |
| --- | --- | --- | --- |
| Local | Development and tests | Local Supabase stack or a dedicated dev project | Never point local tests at production |
| Staging | Pre-production verification | Separate staging project | Separate Auth email templates and service-role key |
| Production | Live users | Production project | Access restricted; no test data writes |

Rules:

1. Each environment uses a **separate Supabase project** (or a local stack).
2. Each environment has its own anon and service-role keys. Never reuse keys
   across environments.
3. `NEXT_PUBLIC_SITE_URL` must match the deployed origin for that environment so
   verification and reset links return to the right app.
4. Local `.env.local` must not contain production credentials.
5. Vercel environment variables (Preview/Production) are separate from local
   files. Do not copy production values into preview environments.

## Git history and `.env.local`

Historically `.env.local` was tracked in this repository. In Phase 2 the file was
**removed from the Git index** (`git rm --cached .env.local`) while the local
working copy and its uncommitted edits were preserved. The file is now covered by
`.gitignore`.

Implications:

- Anyone with access to prior commits may be able to read whatever was committed
  there. Treat any credential that ever appeared in the file as exposed.
- **Rotate any real Supabase anon/service-role keys and any third-party tokens
  that appeared in historical commits.**
- History was **not rewritten** in Phase 2 because that requires explicit owner
  approval and coordination with all clones.
- `.env.local.example` contains placeholders only and is safe to track.

Run `npm run secrets:check` before every push. It fails on tracked environment
files, high-confidence credential patterns and committed service-role values.

## Missing access / blocked setup

The local Phase 2 workspace did **not** have:

- Supabase project credentials or a linked Supabase CLI login.
- A running Docker daemon (Docker is installed but the daemon is offline), so a
  local Supabase stack could not be started.
- Vercel project/environment access.

Therefore the following remain owner tasks:

1. Provision separate local/staging/production Supabase projects.
2. Configure Auth email templates and redirect allow-lists for each environment.
3. Link the CLI (`supabase link`) and generate types (`npm run types:generate`).
4. Apply migrations to staging first, run the RLS tests against staging, then
   promote after review.
5. Configure Vercel environment variables for Preview and Production.
6. Configure the monitoring provider DSN if desired.
