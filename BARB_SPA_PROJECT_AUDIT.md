# Barb Spa — Existing Project Audit

**Document version:** 1.1 (Updated for current `feature/phase-2-security-foundation` state)  
**Audit date:** 13 December 2026  
**Repository:** `Code-with-Emmy/barb-spa`  
**Audited branch / revision:** `feature/phase-2-security-foundation` (`19b61ec`)  
**Live site reviewed:** https://barb-spa.vercel.app/  
**Audit scope:** Full repository inspection, local verification only (no production deployment or live DB changes)

---

## 1. Executive summary

Barb Spa is currently a **Next.js 16 + Supabase application with a hardened Phase 2 identity/security foundation and a frontend-led salon/spa booking UI**, not yet a complete transactional marketplace.

The visual layer is distinctive and substantially developed. The landing page, the animated "Discover" brand experience, and the five-stage visual booking flow are real, polished, and responsive. In addition, the `feature/phase-2-security-foundation` branch has already closed the initial prototype's critical auth/RLS gaps by introducing `@supabase/ssr` cookie sessions, server-side `requireUser`/`requireRole` guards, `src/middleware.ts`, rate-limited auth API routes, versioned `supabase/migrations/`, security headers, secret/bundle checks, and 110 passing Vitest + PGlite RLS tests.

Underneath the interface, however, the **marketplace domain** does not yet exist:

- Discovery data is **hardcoded** in `src/data/discoverData.ts` (eight fictional professionals, USD prices, Unsplash stock photography).
- Booking selections in `/book` are **not persisted** in a marketplace booking engine; confirmation is produced from local React state, and the best-effort `appointments` insert requires an authenticated customer session and real `barbers`/`services` UUIDs.
- There is **no payment integration**; "Pay before service" is a UI label, not a verified payment.
- There is **no provider onboarding**, no business/independent distinction, no locations, no at-home services, no approvals, no reviews, and no notifications.
- The admin and staff dashboards are still thin CRUD screens over the five-table prototype schema (plus `customer_profiles`, `customer_addresses`, and `admin_activity_logs` added in Phase 2).

The existing design system, landing experience, and Phase 2 security/auth foundation are valuable and should be retained. The supply catalog, provider onboarding, server-authoritative booking engine, and verified NGN payment layer remain to be built in Phases 3–6.

**Overall classification:** hardened auth/security foundation + strong UI prototype. Not yet production-transactional.

---

## 2. Audit method and evidence

The audit was performed by:

1. Reading the repository, configuration, SQL schema, and every application route/component.
2. Checking Git history, tracked files, branch state, and deployment configuration.
3. Reading the live site at `https://barb-spa.vercel.app/`.
4. Running local verification only:
   - `npm run typecheck` (`next typegen && tsc --noEmit`) — **passed**
   - `npm run lint` (`eslint .`) — **passed** (0 errors, 23 warnings)
   - `npm run secrets:check` — **passed** (112 tracked files checked, no secrets detected)
   - `npm test` (`vitest run`) — **passed** (10 test files, 110 tests including 28 PGlite Postgres RLS tests)
5. Inspecting environment variable **names and lengths only**, without exposing values or secrets.

No production environment variable was changed, no production database was queried, no payment was triggered, and no deployment was made.

---

## 3. Current architecture

### 3.1 Technology stack discovered

| Layer | Technology | Version / note |
|---|---|---|
| Framework | Next.js App Router | `16.2.12`, Turbopack build |
| UI runtime | React / React DOM | `19.2.8` |
| Language | TypeScript | `5.9.3`, `strict: true` |
| Styling | Tailwind CSS | `3.4.19` plus a large custom CSS token system |
| Animation | GSAP + ScrollTrigger | `3.15.1` |
| Icons | Lucide React | `0.475.0` |
| Dates | date-fns | `3.6.0` |
| Backend SDK | `@supabase/supabase-js` | `2.111.0` |
| Database | Supabase PostgreSQL (declared) | Schema in `supabase-schema.sql` |
| Auth | Supabase Auth (declared) | Email/password, browser client |
| Storage | Supabase Storage (declared) | Public `barbers` bucket, configured manually |
| Hosting | Vercel | No `vercel.json`; live site matches repository |
| Package manager | npm | `.npmrc` sets `legacy-peer-deps=true` |
| Tests | None | No test runner, no test files |
| CI/CD | None in repository | Vercel Git integration only |

### 3.2 Runtime shape (current `feature/phase-2-security-foundation` state)

- **Public UI routes** (`/`, `/book`, `/auth/login`, `/auth/signup`, `/auth/forgot-password`, `/auth/reset-password`, `/auth/verify-email`) are client-rendered or interactive, while **protected routes** (`/account`, `/admin/dashboard/*`, `/staff/dashboard/*`) are wrapped in Server Component layouts/pages (`requireUser` / `requireRole`) backed by `src/middleware.ts`.
- **Server API routes** now exist for auth (`POST /api/auth/login`, `signup`, `logout`, `forgot-password`, `reset-password`, `resend-verification`, `GET /auth/callback`) and health (`GET /api/health`), with Zod validation and in-process rate limiting.
- **Supabase clients** are split into `src/lib/supabase/client.ts` (browser), `server.ts` (SSR cookies), `middleware.ts`, and `admin.ts` (guarded by `server-only`), with `src/lib/supabase.ts` kept as a browser-only compatibility re-export.
- **Marketplace domain mutations** (booking persistence, availability, payments) are not yet server-authoritative: `/book` still runs in the browser and admin/staff dashboard pages still query Supabase directly from the browser.
- If Supabase environment variables are absent (`isSupabaseConfigured === false`), the client uses placeholder values and auth APIs return `503`.

### 3.3 Project structure

```
src/
  app/
    page.tsx                         Discover landing page
    book/page.tsx                    5-stage visual booking flow (1,229 lines)
    auth/login/page.tsx              Supabase email/password login
    auth/signup/page.tsx             Customer / provider signup
    admin/dashboard/                 Admin layout + 3 management screens
    staff/dashboard/                 Provider/staff appointment list
    globals.css                      Design tokens, layout, animation styles
  components/
    discover/                        Landing page sections, preloader, menu, icons
    BookingSection.tsx               Legacy/unused
    Button.tsx, MaskedCard.tsx       Legacy/unused
    Navbar.tsx                       Legacy/unused
    Section1Hero.tsx                 Legacy/unused
    Section2Services.tsx             Legacy/unused
    Section3Spa.tsx                  Legacy/unused
    SplashScreen.tsx                 Legacy/unused
  data/discoverData.ts               727 lines of hardcoded marketplace content
  hooks/                             Landing-page animation/layout hooks
  lib/
    supabase.ts                      Browser client + unused admin client
    auth.ts                          Browser-side auth helpers
public/
  PPMondwest-Regular.woff2           0-byte file (font is not actually usable)
supabase-schema.sql                  5-table prototype schema + RLS
```

### 3.4 Deployment

- Hosted on Vercel; the live page content matches the current repository.
- Git remote: `https://github.com/Code-with-Emmy/barb-spa.git`.
- No preview/production environment separation is documented in the repository.
- No `vercel.json`, no security headers, no redirects, no cron jobs, no webhook configuration.
- A Vercel build log was accidentally committed as the content of `.env.local` in an earlier revision. It records a failed `npm install` caused by a `lucide-react` / React peer dependency conflict. The current `.npmrc` (`legacy-peer-deps=true`) appears to be the workaround for that failure.
- The actual Vercel environment variables are not visible from the repository and must be confirmed in the Vercel dashboard. The local `.env.local` currently contains only placeholder values.

---

## 4. Route and page inventory

| Route | Purpose | Current status | Notes |
|---|---|---|---|
| `/` | Discover landing page | **Working** | Real GSAP animation, preloader, theme toggle, hero, showcase, team, how-to-book sections. Content is hardcoded. |
| `/book` | Five-stage booking flow | **Visual demo only** | Selection and confirmation work in the browser. No durable booking, no payment, no availability, no auth. |
| `/account` | Protected customer account | **Working (Phase 2)** | Server-rendered (`requireUser`), shows profile, verification state, saved addresses (`customer_addresses`). |
| `/auth/login` | Customer/provider login | **Working (Phase 2)** | Calls `POST /api/auth/login` with server-side role redirect and rate limiting. |
| `/auth/signup` | Customer/provider signup | **Working (Phase 2)** | Calls `POST /api/auth/signup`; stores onboarding intent in metadata while DB trigger always provisions `customer`. |
| `/admin/dashboard` | Admin overview | **Partially working** | Protected server-side by `requireRole(['admin'])`, but client page still reads prototype tables and calculates inaccurate revenue. |
| `/admin/dashboard/barbers` | Barber CRUD | **Partially working** | Create/edit/delete/activate barbers, upload to public bucket. Depends on admin RLS and manual role assignment. |
| `/admin/dashboard/services` | Service CRUD | **Partially working** | Global service catalog, USD prices, three categories (`haircut`, `spa`, `package`). No provider ownership. |
| `/admin/dashboard/appointments` | Appointment management | **Partially working** | Edit status/notes, hard-delete. No audit trail, no payment context, no refunds, no state-machine enforcement. |
| `/admin/dashboard/settings` | Linked from sidebar | **Broken** | Route does not exist; clicking it produces a 404. |
| `/staff/dashboard` | Provider/staff appointments | **Partially working (Phase 2)** | Protected server-side by `requireRole(['staff', 'admin'])`; Phase 2 RLS migration added `appointments_update_staff`, though mobile layout and provider onboarding are still missing. |

---

## 5. Functionality classification

### 5.1 Working

1. **Landing page presentation** — responsive, animated, themed, and visually consistent on desktop and mobile.
2. **Theme preference** — persisted in `localStorage` and shared between landing and booking pages.
3. **Progressive booking interaction** — the drag/tap turntable, service cards, day cards, time cards, guest form, local "booked" counter, and slide-over work as a front-end experience.
4. **Supabase email/password authentication** — sign-in and sign-up calls execute when Supabase is configured.
5. **Admin CRUD screens** — they issue real Supabase queries and will operate if the schema, RLS, and an admin role are correctly configured.
6. **Type checking and production build** — both pass locally.
7. **Basic reduced-motion handling** — the preloader and major animations check `prefers-reduced-motion`.

### 5.2 Incomplete

1. **Provider accounts** — signup offers "Barber / Spa / Both", but the database has only `customer`, `staff`, and `admin` roles. Provider onboarding, business identity, documents, and approval are absent.
2. **Booking persistence** — the insert path omits `customer_id` and is not tied to a logged-in user; under current RLS it should fail. The UI does not surface the failure.
3. **Admin dashboard metrics** — "revenue" sums the once-per-service price of completed appointments rather than actual transaction amounts; duplicate services are undercounted and inactive services can be missed.
4. **Availability** — `barber_availability` exists in SQL but is never used by any page. Days and time slots are fixed arrays.
5. **Image upload** — admin barber uploads rely on a manually created public bucket and have no file-size, MIME-type, or authorization policy in the repository.
6. **Error handling** — most Supabase errors are logged to the console or silently swallowed; users see success states regardless.
7. **Role-based routing** — login routes by client-side profile role; there is no server enforcement or redirect middleware.

### 5.3 Broken

1. **`npm run lint`** — `next lint` has been removed in Next.js 16; the script resolves to a directory named `lint` and exits with an error.
2. **Staff appointment updates** — no staff `UPDATE` RLS policy, so confirm/complete actions fail for staff users.
3. **Admin settings link** — `/admin/dashboard/settings` does not exist.
4. **Provider signup role** — the `handle_new_user` trigger always inserts `role = 'customer'`. The selected provider role is then written by a browser-side `upsert` that may succeed only because the self-update policy is permissive; there is no INSERT policy on `profiles`, so the result depends on trigger timing and upsert conflict handling. The role is client-controlled, unaudited, and not verified by the server.
5. **Booking confirmation integrity** — a user sees "See you…" even when no database record was created and no payment occurred.
6. **Mobile admin/staff dashboards** — a fixed 256 px sidebar and `ml-64` main area with no mobile navigation make the dashboards unusable on phones.
7. **PPMondwest font** — the only local font file is 0 bytes, while admin screens reference `font-['PP_Mondwest']`; the intended brand font is unavailable.

### 5.4 Mocked or simulated

| Simulated behaviour | Reality |
|---|---|
| Eight named professionals and their profiles | Hardcoded fictional entries in `discoverData.ts` |
| Service catalog and prices | Hardcoded USD values; not provider-owned |
| "Open until 7 PM", "Quiet midday hours" | Decorative strings, not availability |
| Five available days | Generated from the current date, with no schedule lookup |
| Seven time slots | Static array, always shown as available |
| "Booked / 0" visit bag | Local React state; lost on refresh |
| "Pay before service" | No payment provider, no charge, no verification |
| "Paid before service" confirmation | UI text only |
| Admin revenue | Derived estimate from service prices, not settled payments |
| "My daily bookings" / staff portal | Prototype list, not a provider operations product |

---

## 6. Database and data model (current)

`supabase-schema.sql` defines five tables:

| Table | Purpose | Key observations |
|---|---|---|
| `profiles` | Mirror of `auth.users` | Role check allows only `admin`, `staff`, `customer`. No provider/business type. No account status. |
| `barbers` | Professional record | Single-person model only. No provider type, business, location, bio media, verification, rating, or staff relationship. |
| `services` | Global service catalog | Not owned by a provider. Only `haircut`, `spa`, `package`. Price stored as `DECIMAL`, duration in minutes. |
| `appointments` | Booking record | No duration, end time, price snapshot, payment status, location, service mode, approval state, hold expiry, or idempotency key. `customer_id` is nullable. |
| `barber_availability` | Weekly schedule | Defined but unused. Only one row per barber per weekday. |

### 6.1 Missing data structures

There is no representation of:

- Customers as distinct profiles
- Independent professionals vs businesses
- Business staff and permissions
- Provider locations and service areas
- At-home coverage
- Service pricing variants (in-store vs at-home)
- Service add-ons, buffers, or travel time
- Portfolios and media moderation
- Booking status history
- Payments, deposits, refunds, commissions, ledgers, payouts
- Reviews and provider replies
- Favourites
- Notifications
- Verification/KYC records
- Cancellation policies
- Disputes
- Admin activity logs
- Cities, local government areas, or geospatial data
- Platform settings and fee rules

### 6.2 Schema quality issues

- `appointments.customer_id` is nullable, so anonymous/orphan bookings are structurally allowed.
- No database constraint prevents overlapping appointments for the same professional.
- No `NOT NULL` on several fields that the UI assumes (`customer_id`, `barber_id`, `service_id`).
- `barbers.profile_id` is nullable and not unique, so duplicate professional records can point at one account.
- `services` has no provider foreign key, making it impossible to model a real marketplace catalog.
- `specialties TEXT[]` is denormalized and cannot be filtered or indexed efficiently.
- The updated-at trigger pattern is sound, but no business-state transition rules exist.
- No soft deletes; admin deletes are destructive and unaudited.
- No currency column; the UI mixes USD symbols with a Nigeria-first business context.

---

## 7. Authentication and authorization

### 7.1 Authentication

- Supabase Auth email/password is used through `@supabase/supabase-js` in the browser.
- No `@supabase/ssr` package, no cookie-based server session, no middleware, no auth callback route.
- No password reset, email verification gate, magic link, phone OTP, or multi-factor authentication.
- No account suspension or deletion flow.
- The "demo mode" bypasses authentication when Supabase is not configured, which makes the UI appear functional while providing no security boundary.

### 7.2 Authorization

- Admin and staff route protection is implemented **only in client-side `useEffect` checks**. A determined user can load the route shell; actual data access depends on RLS.
- The real authorization boundary is RLS, and it has material gaps:

| Finding | Severity | Detail |
|---|---|---|
| **Privilege escalation via `profiles` UPDATE** | **Critical** | `Users can update own profile` permits updating any column of the caller's row, including `role`. Setting `role = 'admin'` satisfies every admin RLS subquery and grants control over barbers, services, and appointments. |
| Recursive policy pattern | High | `profiles` admin policy queries `profiles`; `barbers`/`services`/`appointments` policies also query `profiles`. This pattern can trigger `infinite recursion detected in policy for relation profiles` and should be replaced with a security-definer helper or JWT claims. |
| Staff cannot update appointments | High | Staff have SELECT but no UPDATE policy; the staff dashboard's confirm/complete buttons fail. |
| No INSERT policy for `profiles` | Medium | The trigger creates rows as definer, but the browser upsert in `signUp` has no INSERT path. Provider role persistence relies on the permissive self-update policy and upsert conflict behaviour rather than an explicit server workflow. |
| No provider role | High | `role IN ('admin','staff','customer')` cannot represent the marketplace's core actor. |
| No server-side permission checks | High | All mutations are direct browser calls; there is no second line of defence. |
| No audit trail | Medium | No record of who changed a role, deleted an appointment, or approved a provider. |
| No rate limiting / abuse controls | Medium | Public Auth and PostgREST endpoints have no platform-level throttling. |
| No email verification enforcement | Medium | Accounts can transact without a verified email. |
| No admin MFA | Medium | Admin access is password-only. |

---

## 8. Payments

**Status: not implemented.**

- No payment provider SDK, API route, webhook, checkout, tokenization, or server-side verification exists.
- "Pay before service" only changes button text and the confirmation sentence.
- No deposit rules, commission calculation, ledger, refund, payout, or reconciliation.
- No currency handling; prices are displayed in USD, while the target market is Nigeria and the required currency is NGN.
- The browser is trusted for the notion of "paid", violating the core requirement that payment confirmation must come from a verified server-side provider event.

This is a **launch blocker** and the highest-risk business gap after authorization.

---

## 9. Security, privacy, and operational risks

### 9.1 Critical

1. **Role escalation through self-service profile update** — see §7.2. Must be fixed before any real user data is stored.
2. **No payment verification** — the product currently tells customers they have paid when no money moved.
3. **False booking confirmation** — users are told a booking exists when persistence normally fails.

### 9.2 High

4. **`.env.local` is tracked by Git.** The current working copy contains placeholders, and the committed revision contains a Vercel build log rather than secrets. The file must nevertheless be untracked and purged from history before any real credential is added. A future commit could leak the service-role key.
5. **Service-role environment variable is referenced in a module imported by client components.** `src/lib/supabase.ts` reads `SUPABASE_SERVICE_ROLE_KEY` and exports `supabaseAdmin` alongside the browser client. Next.js does not inline non-`NEXT_PUBLIC_` variables into client bundles, and `supabaseAdmin` is currently unused, but the mixing of server and browser concerns is unsafe. Split into `supabase/client.ts`, `supabase/server.ts`, and `supabase/admin.ts`.
6. **No server-side validation.** Browser-supplied values are written directly to the database. RLS is the only filter, and `profiles` permits mass assignment of `role`.
7. **Public storage bucket with no repository-managed policies.** Uploads need MIME, size, ownership, and moderation controls.
8. **PII exposure risk.** Phone numbers and customer identity will be handled by the platform; no retention policy, encryption strategy, access logging, or NDPR compliance process exists.
9. **No security headers.** No CSP, HSTS, `X-Frame-Options`, `Referrer-Policy`, or permissions policy is configured.

### 9.3 Medium

10. No audit log for administrative actions.
11. No monitoring, alerting, error tracking, or uptime checks.
12. No backup/restore or disaster-recovery procedure documented.
13. No rate limiting or bot protection on auth, booking, or review endpoints.
14. No Terms of Service, Privacy Policy, cancellation policy, or provider agreement pages.
15. External images are loaded directly from Unsplash with no content security policy or availability guarantee.
16. No dependency vulnerability scanning or automated update process.
17. Repository pack size is approximately **385 MB**, largely because `.next` build output was previously committed. It has since been removed from the working tree, but history remains bloated and clones are slow.
18. `next-env.d.ts` is tracked and changes on every build; it is generated and should not create noise in diffs.

---

## 10. Accessibility, performance, SEO, and UX findings

### Accessibility

**Strengths:** semantic sections, meaningful `alt` text on most imagery, `aria-label` on the theme toggle, reduced-motion branches, and large touch targets.

**Concerns:**

- Custom drag/tap turntables and card selectors are `<div>`/`<button>` hybrids without full keyboard semantics (arrow-key navigation, roving tabindex, or announced selection).
- No visible focus strategy across the design system; many controls rely on hover.
- Theme contrast has not been audited against WCAG 2.2 AA.
- The fixed admin/staff layout has no mobile navigation and is not usable below tablet width.
- The preloader can delay access to content; reduced-motion users are handled, but slow-network users are not.
- Several animated headings split text into spans, which can affect screen-reader pronunciation.

### Performance

- All routes are client components; the landing page ships GSAP, ScrollTrigger, and a large component tree before content becomes interactive.
- Remote Unsplash images are loaded as raw `<img>` elements at 900–1600 px widths, with no `next/image`, responsive `srcset`, explicit dimensions, blur placeholders, or caching strategy.
- Six Google font families are requested in one render-blocking stylesheet.
- The preloader intentionally withholds the interface while remote images load.
- No performance budget, Lighthouse CI, or Core Web Vitals monitoring exists.
- The 0-byte local font adds a failed request without benefit.

### SEO and metadata

- Only the root layout defines metadata. There are no per-page titles/descriptions, Open Graph images, canonical URLs, `robots.txt`, sitemap, structured data, or local-business schema.
- Marketplace pages that will need to rank (provider profiles, service/category/location pages) do not exist yet.
- The booking page and dashboards are client-heavy and not designed for indexing.

### UX

- The landing experience is premium but long; the path to a real provider, price, and slot is not yet a true discovery journey.
- The booking flow cannot answer: "Who is near me?", "Who is available at 6 pm?", "What does it cost in naira?", "Is this in-store or at home?", "Is this provider verified?"
- Error, empty, and loading states are largely absent in dashboard screens.
- No comparison, filtering, sorting, saved providers, booking history, or reviews.

---

## 11. Technical debt inventory

| Area | Debt | Impact |
|---|---|---|
| Architecture | No server/API layer; browser writes directly to database | Cannot enforce business rules, payments, or approvals safely |
| Auth | Client-only guards; no SSR session | Weak route protection and poor UX on refresh |
| Data | Five-table prototype schema; hardcoded content | Cannot model the marketplace |
| Booking | Fixed arrays; no availability engine; no holds | Double bookings and false confirmations |
| Payments | None | No revenue, no trust |
| Admin | CRUD-only, no workflow | Cannot operate a marketplace |
| Provider | Not modelled | Core supply side absent |
| Error handling | Silent catches and console logs | Users cannot recover from failure |
| Validation | Browser `required` only | Invalid or malicious data reaches the database |
| Types | Loose `any` casts in dashboard forms; local row interfaces | Drift from schema |
| Testing | Zero automated tests | Regressions are undetectable |
| Lint | Broken script / incompatible versions | No static quality gate |
| CI | None | No repeatable verification |
| Assets | Stock imagery, 0-byte font, no image pipeline | Brand and performance risk |
| Repo hygiene | Tracked `.env.local`, tracked generated file, 385 MB history | Security and onboarding friction |
| Dead code | Eight unused legacy components and several unused hooks | Confusion and maintenance cost |
| Observability | None | Incidents will be discovered by customers |
| Documentation | README describes a different, simpler product and an obsolete structure | Misleading for new contributors |

---

## 12. What should be retained

1. **The Discover visual identity** — warm sand/champagne palette, editorial typography, dark/light token system, restrained motion.
2. **The landing page composition** — hero, showcase, team, and how-to-book sections, once their content is connected to real supply.
3. **The progressive booking interaction pattern** — photo-first selection is distinctive and can be adapted to real providers, services, days, and slots.
4. **The Next.js App Router + TypeScript + Tailwind + GSAP stack** — appropriate for the product; no rewrite is justified.
5. **Supabase as the initial backend platform** — PostgreSQL, Auth, Storage, and RLS fit the roadmap, provided the security model is rebuilt.
6. **Vercel hosting** — suitable for Next.js; add preview environments and CI.
7. **The existing admin CRUD screens as workflow references** — retain their visual language while replacing their data model and permissions.

## 13. What should not be retained as-is

1. Hardcoded professionals, services, prices, days, and time slots.
2. The browser-only authorization model.
3. The `profiles` self-update policy and all recursive RLS policy subqueries.
4. The USD pricing and "pay before/after" simulation.
5. The five-table schema as the production schema.
6. Silent failure handling and console-only errors.
7. Client-side "demo mode" that bypasses authentication.
8. The public, unvalidated image upload path.
9. Dead legacy components and the broken lint command.

---

## 14. Critical risks and dependencies

### Blocking risks

1. **Authorization vulnerability** — must be closed before onboarding any real account.
2. **No payment provider account/credentials** — Paystack (recommended) or Flutterwave merchant account, webhook secret, and settlement details are required.
3. **No real provider supply** — the marketplace cannot launch on fictional data. A Lagos pilot cohort and verification process are needed.
4. **No legal/operational policies** — customer terms, provider agreement, cancellation/refund policy, privacy notice, and commission terms must be approved.
5. **No production Supabase project separation** — development, staging, and production must be distinct; production data must never be used for testing.

### External dependencies to confirm

- Supabase project URL, anon key, service-role key, and database access for migrations.
- Vercel project ownership, environment variables, and domain/DNS control.
- Payment provider merchant account and KYC status.
- Email provider (e.g., Resend) and SMS/WhatsApp provider (e.g., Termii) accounts and sender IDs.
- Business registration, support contact, and refund/commission decisions from the product owner.

### Open decisions

- Commission rate and who pays it.
- Deposit percentage and whether deposits are refundable.
- Cancellation windows, late-cancellation fees, and no-show policy.
- Payout cadence and settlement account requirements.
- Verification documents for independent professionals vs registered businesses.
- Whether at-home services launch in Phase 1 of the marketplace or after in-store supply is stable.
- Launch geography within Lagos (island/mainland cohorts) and service-radius rules.

---

## 15. Audit conclusion

Barb Spa has a credible brand and a strong interaction prototype, but it does not yet have the technical or operational foundations of a marketplace. The correct next move is **not** a visual redesign and **not** an incremental patch of the current booking button. It is a controlled foundation phase that:

1. closes the authorization vulnerability and separates server/browser responsibilities;
2. introduces a real marketplace schema with provider ownership;
3. replaces hardcoded discovery with database-backed provider, service, category, and location data;
4. builds the booking engine and payment verification as server-authoritative workflows; and
5. preserves the existing design language throughout.

The detailed requirements, target architecture, and phased roadmap are in the companion documents:

- `BARB_SPA_PRODUCT_REQUIREMENTS.md`
- `BARB_SPA_SYSTEM_ARCHITECTURE.md`
- `BARB_SPA_IMPLEMENTATION_ROADMAP.md`
