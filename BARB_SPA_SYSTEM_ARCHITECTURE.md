# Barb Spa — System Architecture

**Document version:** 1.0  
**Status:** Proposed architecture for approval  
**Baseline:** Existing Next.js 16 App Router + Supabase + Vercel application  
**Market:** Nigeria (Lagos first), NGN, Africa/Lagos timezone

---

## 1. Architecture principles

1. **Preserve what works.** Keep the Next.js App Router, TypeScript, Tailwind, GSAP, Supabase, and Vercel foundation. Do not rewrite the frontend in another framework.
2. **Server-authoritative marketplace.** Pricing, availability, booking state, approvals, payments, commissions, and permissions are decided on the server.
3. **Database as the source of truth.** Supabase PostgreSQL owns users, supply, availability, bookings, payments, reviews, and audit data.
4. **Defence in depth.** Application authorization plus RLS. Neither is trusted alone.
5. **Provider-scoped multi-tenancy.** Every provider-owned row carries a provider (and where relevant location/staff) scope.
6. **Money is a ledger, not a field.** Payments, refunds, commissions, and payouts are immutable financial events with reconciliation.
7. **No credit-card data.** Payment provider handles sensitive instruments.
8. **Mobile-first delivery.** Server rendering and image optimization for discovery; animation is progressive enhancement.
9. **Expand by configuration.** Cities, categories, currencies, fees, and policies are data, not hardcoded constants.
10. **Observable and auditable.** Every sensitive action can be traced to an actor, time, and reason.

---

## 2. Recommended technology stack

| Concern | Recommendation | Rationale |
|---|---|---|
| Frontend | Next.js App Router + React + TypeScript | Already in place; supports server rendering, streaming, and route handlers |
| Styling | Tailwind CSS + existing design tokens | Preserve brand; improve consistency and accessibility |
| Animation | GSAP (landing only) | Keep premium experience; lazy-load and respect reduced motion |
| Database | Supabase PostgreSQL | Existing; strong relational model, RLS, triggers, extensions |
| Auth | Supabase Auth with `@supabase/ssr` | Server-readable sessions, cookies, middleware guards |
| File storage | Supabase Storage (private buckets + signed URLs) | Portfolio and verification documents with access control |
| Payments | Paystack (primary), provider abstraction for future | NGN, cards/bank transfer/USSD, webhooks, refunds, marketplace settlement |
| Email | Resend (or equivalent) | Transactional email |
| SMS/WhatsApp | Termii (or equivalent) | Nigerian delivery and sender IDs |
| Background jobs | Vercel Cron + database job table / queue | Hold expiry, reminders, payout reconciliation |
| Validation | Zod | Shared server/client schemas |
| Forms/state | React Hook Form + server actions / route handlers | Consistent validation and error handling |
| Testing | Vitest + React Testing Library, Playwright, pgTAP | Unit, component, end-to-end, database policy tests |
| Observability | Sentry + structured logs + uptime monitor | Error tracking and alerting |
| Analytics | PostHog or privacy-friendly equivalent | Funnel and product metrics |
| CI | GitHub Actions | Typecheck, lint, test, build, security scans |
| Hosting | Vercel | Existing; preview environments per PR |

**Not recommended at this stage:** microservices, a separate API framework, a custom auth system, a NoSQL store, or a native mobile app. The marketplace can be delivered cleanly as a modular monolith on the existing stack.

---

## 3. System context

```
┌────────────────────┐        ┌──────────────────────────────┐
│ Customer (mobile)  │        │ Provider (mobile/desktop)    │
└─────────┬──────────┘        └──────────────┬───────────────┘
          │ HTTPS                            │ HTTPS
          ▼                                  ▼
┌─────────────────────────────────────────────────────────────┐
│                    Next.js on Vercel                        │
│  ┌───────────────┐  ┌────────────────┐  ┌────────────────┐  │
│  │ RSC pages /   │  │ Server Actions │  │ Route Handlers │  │
│  │ UI components │  │ & validation   │  │ & webhooks     │  │
│  └───────────────┘  └────────────────┘  └────────────────┘  │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │ Domain services: discovery, availability, booking,      │ │
│  │ payments, payouts, reviews, notifications, admin        │ │
│  └─────────────────────────────────────────────────────────┘ │
└──────────┬──────────────────────┬───────────────────┬────────┘
           │                      │                   │
           ▼                      ▼                   ▼
┌────────────────────┐  ┌──────────────────┐  ┌─────────────────┐
│ Supabase           │  │ Paystack         │  │ Resend / Termii │
│ Postgres + Auth +  │  │ payments,        │  │ email / SMS     │
│ Storage + Realtime │  │ refunds, payouts │  │ notifications    │
└────────────────────┘  └──────────────────┘  └─────────────────┘
```

### Trust boundaries

- **Browser:** untrusted. May display data and request actions.
- **Next.js server:** trusted application boundary. Holds secrets, validates input, authorizes actions, orchestrates transactions.
- **Supabase:** data boundary. RLS enforces row access; service role bypasses RLS and is server-only.
- **Paystack:** financial source of truth for charge status. Webhooks + server verification are authoritative.
- **Notification providers:** best-effort delivery; failures must not roll back bookings.

---

## 4. Application modules

```
src/
  app/
    (marketing)/                    Public landing, about, legal
    (marketplace)/
      search/                       Search + filters
      c/[...category]/              Category landing pages
      providers/[slug]/             Provider profile
      bookings/[id]/                Booking detail / status
      account/                      Customer account
    (provider)/
      provider/onboarding/
      provider/dashboard/
      provider/services/
      provider/availability/
      provider/bookings/
      provider/earnings/
      provider/settings/
    (admin)/
      admin/dashboard/
      admin/providers/
      admin/users/
      admin/bookings/
      admin/payments/
      admin/disputes/
      admin/reviews/
      admin/categories/
      admin/settings/
      admin/audit/
    api/
      webhooks/paystack/route.ts
      webhooks/notifications/route.ts
      availability/route.ts
      search/route.ts
      payments/initialize/route.ts
      health/route.ts
    auth/
      callback/route.ts
      login/
      signup/
      reset-password/
  components/
    ui/                             Accessible primitives
    marketplace/                    Search, cards, filters, profile
    booking/                        Slot picker, checkout, status
    provider/                       Dashboard components
    admin/                          Admin components
    discover/                       Existing landing experience (retained)
  lib/
    supabase/
      client.ts                     Browser client
      server.ts                     SSR/server client
      admin.ts                      Service-role client (server-only)
    auth/
      session.ts
      permissions.ts
    validation/
      *.ts                          Zod schemas
    payments/
      provider.ts                   PaymentProvider interface
      paystack.ts
      ledger.ts
    booking/
      availability.ts
      state-machine.ts
      pricing.ts
    notifications/
    utils/
  server/
    services/                       Domain services
      discovery-service.ts
      provider-service.ts
      booking-service.ts
      payment-service.ts
      review-service.ts
      admin-service.ts
    repositories/                   Query/data access
    actions/                        Server actions by domain
  db/
    migrations/                     Supabase migrations
    seed/                           Development/test seed data only
    policies/                       RLS policy source and tests
  types/
    database.ts                     Generated Supabase types
```

### Module responsibilities

| Module | Responsibility | Must not |
|---|---|---|
| Discovery | Search, filters, category pages, profile read models | Mutate bookings |
| Provider | Onboarding, profile, services, availability, staff, coverage | Read other providers' private data |
| Booking | Holds, requests, approvals, state transitions, history | Trust client price/status |
| Payment | Initialize, verify, webhook, ledger, refund, payout | Store card data or trust redirects |
| Review | Eligibility, submission, moderation, replies | Allow unverified reviews |
| Notification | Templates, delivery, retries, preferences | Block core transactions on failure |
| Admin | Verification, moderation, finance, disputes, audit | Allow unaudited sensitive actions |
| Auth | Sessions, roles, permissions, MFA | Rely on client-side guards |

---

## 5. Environment and deployment architecture

### 5.1 Environments

| Environment | Purpose | Data |
|---|---|---|
| Local | Development | Supabase local or dedicated dev project; seed data only |
| Preview | Every pull request | Separate Supabase project/branch; synthetic data |
| Staging | Pre-production verification | Production-like, synthetic data, Paystack test keys |
| Production | Live marketplace | Real data, live Paystack keys, restricted access |

- No production credentials in local or preview environments.
- No production data copied to non-production.
- Database migrations are versioned and applied through CI, never by hand in production.
- Vercel preview deployments must not process live payments.

### 5.2 Required environment variables (names only)

```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY              # server only
NEXT_PUBLIC_APP_URL
PAYSTACK_SECRET_KEY                    # server only
NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY
PAYSTACK_WEBHOOK_SECRET                # if separate
RESEND_API_KEY                         # server only
TERMII_API_KEY                         # server only
TERMII_SENDER_ID
SENTRY_DSN
CRON_SECRET
```

Rules:

- All secrets live in Vercel/Supabase secret stores, never in Git.
- `SUPABASE_SERVICE_ROLE_KEY` is imported only by `lib/supabase/admin.ts` tagged `server-only`.
- Client bundles must contain only `NEXT_PUBLIC_*` values.
- `.env.local` must be untracked and removed from Git history before any real credential is introduced.

---

## 6. Authentication and authorization architecture

### 6.1 Authentication

- Supabase Auth with email/password and phone OTP (Nigeria-friendly).
- Use `@supabase/ssr` to store sessions in HTTP-only cookies and refresh them in middleware.
- Require email verification before first booking or provider onboarding.
- Password reset and secure session revocation.
- Admin accounts require MFA (TOTP) before production launch.
- OAuth (Google/Apple) may be added later; not required for MVP.

### 6.2 Role model

Use platform roles and provider-scoped membership separately:

```
profiles.role: 'customer' | 'provider' | 'admin' | 'support' | 'finance'
provider_members.role: 'owner' | 'manager' | 'staff'
```

A provider account is a `profiles` row with role `provider` plus an approved `providers` row. Business staff are also `profiles` rows linked through `provider_members`; they do not need a separate global role.

**Do not** encode authorization in user-editable metadata or in a single `profiles.role` column alone. Provider-scoped access must be checked against `provider_members`.

### 6.3 Permission checks

Every server action/route handler follows:

1. Authenticate (session exists, user active, email verified).
2. Resolve platform role and provider membership.
3. Validate input with Zod.
4. Authorize the specific resource (`provider_id`, `booking.customer_id`, `location_id`).
5. Execute in a transaction where needed.
6. Record an audit event for sensitive actions.
7. Return a typed result.

Client-side guards remain for UX, never for security.

### 6.4 RLS strategy

- RLS enabled on every table.
- Default deny.
- Public read policies limited to published/approved rows.
- Customer policies scoped to `auth.uid()`.
- Provider policies scoped through `provider_members` membership (use a `SECURITY DEFINER` helper function to avoid recursive policy evaluation).
- Admin policies use a `SECURITY DEFINER` `is_admin()` helper or JWT claims, not a subquery on `profiles`.
- Service role is never used in browser code.
- RLS policy tests are part of CI.

Example helper pattern:

```sql
create or replace function public.current_profile_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_provider_member(p_provider_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.provider_members
    where provider_id = p_provider_id
      and profile_id = auth.uid()
      and is_active = true
  );
$$;
```

---

## 7. Data model

All primary keys are UUIDs. All timestamps are `timestamptz` in UTC. Monetary values are integers in minor units (kobo). Every table includes `created_at` and, where mutable, `updated_at`.

### 7.1 Identity and accounts

#### `profiles`
Mirrors `auth.users`.

| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | FK `auth.users(id)` on delete cascade |
| `role` | enum `platform_role` | `customer`, `provider`, `admin`, `support`, `finance` |
| `full_name` | text | Required after onboarding |
| `email` | citext | Unique, synced from auth |
| `phone` | text | E.164; unique where verified |
| `phone_verified_at` | timestamptz | |
| `avatar_url` | text | |
| `status` | enum `account_status` | `active`, `suspended`, `deleted` |
| `suspended_reason` | text | |
| `last_seen_at` | timestamptz | |
| `created_at`, `updated_at` | timestamptz | |

**Critical:** `role` is never writable by the account owner. A database trigger or column grant restricts updates to service role/admin functions.

#### `customer_profiles`
| Column | Type | Notes |
|---|---|---|
| `profile_id` | uuid PK/FK | |
| `default_address_id` | uuid | |
| `marketing_opt_in` | boolean | |
| `notes` | text | |

#### `customer_addresses`
| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `customer_id` | uuid FK | |
| `label` | text | Home/Work |
| `address_line` | text | Private |
| `area` | text | |
| `city` | text | |
| `state` | text | |
| `latitude`, `longitude` | numeric | |
| `is_default` | boolean | |
| `created_at` | timestamptz | |

### 7.2 Supply

#### `providers`
| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `owner_profile_id` | uuid FK profiles | |
| `provider_type` | enum | `independent`, `business` |
| `display_name` | text | |
| `legal_name` | text | Private |
| `slug` | citext unique | Public URL |
| `bio` | text | |
| `status` | enum `provider_status` | `draft`, `submitted`, `under_review`, `changes_requested`, `approved`, `rejected`, `suspended` |
| `verification_status` | enum | `unverified`, `pending`, `verified`, `rejected`, `expired` |
| `rating_avg` | numeric(3,2) | Derived, cached from reviews |
| `rating_count` | integer | Derived |
| `completed_bookings_count` | integer | Derived |
| `response_time_minutes` | integer | Derived |
| `instant_book_enabled` | boolean | |
| `at_home_enabled` | boolean | |
| `profile_image_url` | text | |
| `cover_image_url` | text | |
| `languages` | text[] | |
| `amenities` | text[] | |
| `published_at` | timestamptz | |
| `created_at`, `updated_at` | timestamptz | |

Unique: `slug`. Indexes: `status`, `provider_type`, `rating_avg`, GIN on `languages`.

#### `provider_members`
| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `provider_id` | uuid FK | |
| `profile_id` | uuid FK | |
| `role` | enum `provider_member_role` | `owner`, `manager`, `staff` |
| `is_active` | boolean | |
| `invited_by` | uuid | |
| `created_at`, `updated_at` | timestamptz | |

Unique: (`provider_id`, `profile_id`).

#### `provider_locations`
| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `provider_id` | uuid FK | |
| `name` | text | |
| `address_line` | text | |
| `area` | text | |
| `city` | text | |
| `state` | text | |
| `country` | text | default NG |
| `latitude`, `longitude` | numeric | |
| `phone` | text | |
| `timezone` | text | default `Africa/Lagos` |
| `is_primary` | boolean | |
| `is_active` | boolean | |
| `created_at`, `updated_at` | timestamptz | |

Index: (`city`, `area`), geospatial index on coordinates.

#### `provider_verifications`
| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `provider_id` | uuid FK | |
| `verification_type` | enum | `identity`, `business`, `address`, `payout` |
| `status` | enum | `pending`, `approved`, `rejected`, `expired` |
| `document_type` | text | |
| `document_storage_path` | text | Private bucket |
| `document_hash` | text | |
| `reviewed_by` | uuid | |
| `reviewed_at` | timestamptz | |
| `rejection_reason` | text | |
| `expires_at` | timestamptz | |
| `created_at` | timestamptz | |

#### `provider_service_areas`
| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `provider_id` | uuid FK | |
| `city` | text | |
| `area` | text | |
| `center_latitude`, `center_longitude` | numeric | |
| `radius_km` | numeric | |
| `travel_fee_kobo` | bigint | |
| `minimum_booking_kobo` | bigint | |
| `is_active` | boolean | |

For complex polygons later, add PostGIS `geography(Polygon, 4326)`.

### 7.3 Catalog

#### `service_categories`
| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `parent_id` | uuid FK self | |
| `name` | text | |
| `slug` | citext unique | |
| `description` | text | |
| `icon` | text | |
| `image_url` | text | |
| `sort_order` | integer | |
| `is_active` | boolean | |
| `seo_title`, `seo_description` | text | |

#### `services`
| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `provider_id` | uuid FK | |
| `category_id` | uuid FK | |
| `name` | text | |
| `slug` | citext | Unique per provider |
| `description` | text | |
| `duration_minutes` | integer | > 0 |
| `buffer_before_minutes` | integer | >= 0 |
| `buffer_after_minutes` | integer | >= 0 |
| `in_store_price_kobo` | bigint | >= 0 |
| `at_home_price_kobo` | bigint | nullable if unsupported |
| `at_home_travel_fee_kobo` | bigint | |
| `deposit_type` | enum | `none`, `fixed`, `percentage` |
| `deposit_fixed_kobo` | bigint | |
| `deposit_percentage` | numeric(5,2) | 0–100 |
| `booking_mode` | enum | `instant`, `approval` |
| `cancellation_policy_id` | uuid FK | |
| `is_in_store` | boolean | |
| `is_at_home` | boolean | |
| `is_active` | boolean | |
| `is_published` | boolean | |
| `created_at`, `updated_at` | timestamptz | |

Constraints: at least one mode; at-home price present if `is_at_home`; deposit values valid for type; non-negative money.

Indexes: (`provider_id`, `is_published`), (`category_id`, `is_published`), GIN on name/description search vector.

#### `service_staff`
Join table (`service_id`, `provider_member_id`, `location_id`) with unique constraint. Determines who can deliver a service where.

### 7.4 Availability

#### `availability_rules`
| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `provider_id` | uuid FK | |
| `location_id` | uuid FK nullable | |
| `provider_member_id` | uuid FK nullable | |
| `day_of_week` | smallint | 0–6 |
| `start_time` | time | Local time |
| `end_time` | time | Local time |
| `slot_interval_minutes` | integer | |
| `is_active` | boolean | |
| `effective_from`, `effective_to` | date | |

#### `availability_exceptions`
| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `provider_id` | uuid FK | |
| `location_id` | uuid FK nullable | |
| `provider_member_id` | uuid FK nullable | |
| `exception_date` | date | |
| `is_closed` | boolean | |
| `start_time`, `end_time` | time | If open with custom hours |
| `reason` | text | |

#### `time_blocks`
Manual blocks for holidays, personal time, or maintenance.

### 7.5 Bookings

#### `bookings`
| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `reference` | text unique | Human-friendly reference |
| `customer_id` | uuid FK | NOT NULL |
| `provider_id` | uuid FK | NOT NULL |
| `location_id` | uuid FK nullable | Required for in-store |
| `service_id` | uuid FK | |
| `provider_member_id` | uuid FK nullable | Assigned professional |
| `service_mode` | enum | `in_store`, `at_home` |
| `status` | enum `booking_status` | See §8 |
| `start_at`, `end_at` | timestamptz | UTC |
| `timezone` | text | Snapshot |
| `customer_address_id` | uuid FK nullable | For at-home |
| `customer_name`, `customer_phone`, `customer_email` | text | Snapshots |
| `notes` | text | |
| `currency` | char(3) | NGN |
| `service_price_kobo` | bigint | Snapshot |
| `travel_fee_kobo` | bigint | Snapshot |
| `discount_kobo` | bigint | |
| `deposit_due_kobo` | bigint | |
| `total_kobo` | bigint | |
| `amount_paid_kobo` | bigint | |
| `balance_due_kobo` | bigint | |
| `commission_rate` | numeric(5,2) | Snapshot |
| `commission_kobo` | bigint | |
| `provider_net_kobo` | bigint | |
| `cancellation_policy_snapshot` | jsonb | Immutable copy |
| `payment_status` | enum | `unpaid`, `deposit_paid`, `paid`, `partially_refunded`, `refunded`, `failed` |
| `hold_expires_at` | timestamptz | |
| `approval_expires_at` | timestamptz | |
| `idempotency_key` | text unique | |
| `created_at`, `updated_at` | timestamptz | |
| `confirmed_at`, `completed_at`, `cancelled_at` | timestamptz | |

Indexes: (`provider_id`, `start_at`), (`customer_id`, `start_at`), (`status`, `start_at`), (`payment_status`), unique `reference`, unique `idempotency_key`.

**Anti-double-booking:** add an exclusion constraint on active intervals per assignable resource:

```sql
create extension if not exists btree_gist;

alter table bookings
  add constraint bookings_no_overlap
  exclude using gist (
    provider_member_id with =,
    tstzrange(start_at, end_at, '[)') with &&
  )
  where (status in ('held', 'requested', 'approved_pending_payment', 'confirmed'));
```

Where `provider_member_id` may be null for independent providers, use a generated `resource_id` (staff member or provider) that is always non-null for locking. Holds and requests can be excluded from the strict constraint if the product chooses not to reserve slots for approval requests; in that case, enforce a separate `slot_holds` table with its own exclusion constraint.

#### `booking_items` (future multi-service support)
Optional; at launch a booking may reference one service. If multi-service carts are enabled, move service/price fields here and keep totals on `bookings`.

#### `booking_status_history`
| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `booking_id` | uuid FK | |
| `from_status`, `to_status` | enum | |
| `actor_profile_id` | uuid | Nullable for system |
| `actor_type` | enum | `customer`, `provider`, `admin`, `system`, `payment_provider` |
| `reason` | text | |
| `metadata` | jsonb | |
| `created_at` | timestamptz | |

Immutable; no updates or deletes.

#### `slot_holds`
| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `booking_id` | uuid FK | |
| `resource_id` | uuid | Staff/provider resource |
| `start_at`, `end_at` | timestamptz | |
| `expires_at` | timestamptz | |
| `released_at` | timestamptz | |
| `created_at` | timestamptz | |

Exclusion constraint on (`resource_id`, range) where `released_at is null`.

### 7.6 Payments and finance

#### `payments`
| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `booking_id` | uuid FK | |
| `customer_id` | uuid FK | |
| `provider` | enum | `paystack`, future |
| `provider_reference` | text unique | |
| `provider_transaction_id` | text | |
| `purpose` | enum | `deposit`, `full`, `balance` |
| `amount_kobo` | bigint | |
| `currency` | char(3) | |
| `status` | enum | `initialized`, `pending`, `succeeded`, `failed`, `abandoned`, `reversed` |
| `channel` | text | card, transfer, ussd |
| `authorization_url` | text | |
| `paid_at` | timestamptz | |
| `failure_reason` | text | |
| `metadata` | jsonb | Redacted |
| `created_at`, `updated_at` | timestamptz | |

#### `payment_events`
Immutable webhook/audit log keyed by provider event ID for idempotency.

| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `provider` | enum | |
| `event_id` | text unique | |
| `event_type` | text | |
| `reference` | text | |
| `payload_hash` | text | |
| `payload` | jsonb | Redacted/retained per policy |
| `processed_at` | timestamptz | |
| `processing_result` | text | |
| `created_at` | timestamptz | |

#### `refunds`
id, payment_id, booking_id, amount_kobo, reason, status (`pending`, `processing`, `succeeded`, `failed`), provider_reference, initiated_by, approved_by, timestamps.

#### `platform_fee_rules`
id, scope (`global`, `category`, `provider`), category_id, provider_id, percentage, fixed_kobo, effective_from, effective_to, created_by.

#### `ledger_entries`
Append-only double-entry-style records:

| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `booking_id` | uuid | |
| `payment_id` | uuid | |
| `refund_id` | uuid | |
| `payout_id` | uuid | |
| `account` | enum | `customer_receivable`, `platform_revenue`, `provider_payable`, `payment_processor`, `refund_clearing`, `tax_payable` |
| `direction` | enum | `debit`, `credit` |
| `amount_kobo` | bigint | |
| `currency` | char(3) | |
| `description` | text | |
| `created_at` | timestamptz | |

Ledger rows are never updated or deleted; corrections are new entries.

#### `payouts`
id, provider_id, amount_kobo, status (`pending`, `processing`, `paid`, `failed`), period_start, period_end, bank_account_id, provider_reference, processed_by, timestamps.

#### `provider_bank_accounts`
id, provider_id, bank_code, account_number_encrypted/tokenized, account_name, recipient_code, is_verified, created_at. Never store raw account numbers in client-readable tables.

### 7.7 Engagement and trust

#### `portfolio_media`
id, provider_id, storage_path, caption, service_id, sort_order, moderation_status (`pending`, `approved`, `rejected`), created_at.

#### `reviews`
id, booking_id unique, customer_id, provider_id, rating (1–5), title, body, photos jsonb, status (`pending`, `published`, `hidden`, `rejected`), verified_booking boolean, provider_reply, replied_at, created_at, updated_at.

#### `favourites`
(customer_id, provider_id) composite PK, created_at.

#### `notifications`
id, profile_id, type, channel, template_key, payload jsonb, status (`queued`, `sent`, `delivered`, `failed`, `read`), provider_message_id, scheduled_for, sent_at, read_at, created_at.

#### `cancellation_policies`
id, name, description, free_cancellation_hours, late_cancellation_fee_type, late_cancellation_fee_value, no_show_fee_type, no_show_fee_value, is_default, created_at.

#### `disputes`
id, booking_id, opened_by, against_type, reason, description, status (`open`, `investigating`, `resolved_customer`, `resolved_provider`, `closed`), resolution_notes, resolved_by, resolved_at, created_at, updated_at.

#### `dispute_messages`
id, dispute_id, author_profile_id, body, attachments jsonb, created_at.

#### `admin_activity_logs`
id, actor_profile_id, action, entity_type, entity_id, before jsonb, after jsonb, reason, ip_hash, user_agent_hash, created_at. Append-only.

#### `platform_settings`
Key-value configuration with typed values, versioning, and admin-only write access (commission defaults, hold TTL, approval TTL, reminder timing, feature flags).

### 7.8 Relationship summary

```
auth.users 1─1 profiles
profiles 1─0..1 customer_profiles
profiles 1─0..* provider_members *─1 providers
providers 1─* provider_locations
providers 1─* provider_verifications
providers 1─* provider_service_areas
providers 1─* services *─1 service_categories
services *─* provider_members via service_staff
providers 1─* availability_rules / availability_exceptions / time_blocks
profiles(customer) 1─* bookings *─1 providers
bookings 1─* booking_status_history
bookings 1─* payments 1─* refunds
bookings 1─0..1 reviews
bookings 1─0..1 disputes 1─* dispute_messages
providers 1─* payouts
payments/refunds/payouts 1─* ledger_entries
profiles 1─* notifications
profiles *─* providers via favourites
```

---

## 8. Booking state machine

```
                    ┌─────────────┐
                    │   draft     │
                    └──────┬──────┘
                           │ submit
              ┌────────────┴────────────┐
              ▼                         ▼
        ┌───────────┐             ┌────────────┐
        │   held    │             │ requested  │
        └─────┬─────┘             └─────┬──────┘
              │ payment                 │ provider decision
              ▼                         ├──────────────┐
        ┌───────────┐                   ▼              ▼
        │ confirmed │◄──────────┌────────────────┐  ┌──────────┐
        └─────┬─────┘           │approved_pending│  │ declined │
              │                 │    payment     │  └──────────┘
              │                 └───────┬────────┘
              │                         │ payment
              │                         ▼
              │                   ┌───────────┐
              │                   │ confirmed │
              │                   └─────┬─────┘
              │                         │
              ├──────────────┬──────────┴─────────┐
              ▼              ▼                    ▼
        ┌───────────┐  ┌────────────┐      ┌──────────────┐
        │ completed │  │ cancelled  │      │    no_show   │
        └───────────┘  └────────────┘      └──────────────┘

  held / requested / approved_pending_payment ──► expired
  confirmed ──► disputed ──► completed / cancelled / refunded
```

Transitions are only allowed through server functions. Each transition writes `booking_status_history` and emits domain events.

**Invariants**

- `confirmed` requires a successful payment for the required amount, or an explicitly enabled pay-later policy.
- `requested` never blocks a confirmed booking unless a hold policy is enabled.
- `completed` only after the service end time and provider/customer action.
- `cancelled` records the actor and reason.
- `no_show` requires provider attestation and is auditable.
- A booking cannot move backwards except through an audited correction.

---

## 9. Availability algorithm

Inputs: provider, service, location/staff, date range, mode, timezone.

1. Load active service and provider approval state.
2. Load availability rules for the resource and weekday.
3. Apply exceptions and manual time blocks.
4. Subtract confirmed bookings, active holds, and buffers.
5. For at-home, add travel buffer and validate coverage/radius.
6. Generate candidate start times at the service slot interval.
7. Remove slots before minimum notice or beyond maximum horizon.
8. Return slots with capacity and price context.

All calculations occur server-side. The client displays only server-returned slots and revalidates at hold creation.

**Concurrency:** `create_hold` runs in a transaction:

```sql
select pg_advisory_xact_lock(hashtext(resource_id::text || ':' || date));
-- check overlap with active holds/bookings
-- insert hold
```

Plus the database exclusion constraint as a hard stop. The API translates a conflict into a user-friendly "slot just taken" response.

---

## 10. API boundaries

Use **Next.js Route Handlers** for external/webhook endpoints and **Server Actions** for authenticated in-app mutations. Both share Zod schemas and domain services.

### 10.1 Public read API

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/search` | Search providers/services with filters |
| GET | `/api/categories` | Category tree |
| GET | `/api/providers/[slug]` | Public provider profile |
| GET | `/api/providers/[slug]/services` | Published services |
| GET | `/api/availability` | Server-computed slots |
| GET | `/api/locations` | Cities/areas |

Public endpoints return only published, approved data. No PII.

### 10.2 Customer API

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/bookings/hold` | Validate and hold an instant slot |
| POST | `/api/bookings/request` | Submit an approval request |
| POST | `/api/payments/initialize` | Initialize Paystack payment |
| GET | `/api/bookings/[id]` | Own booking |
| POST | `/api/bookings/[id]/cancel` | Policy-checked cancellation |
| POST | `/api/bookings/[id]/reschedule` | Request reschedule |
| POST | `/api/reviews` | Review completed booking |
| POST | `/api/favourites` | Toggle favourite |

### 10.3 Provider API

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/provider/onboarding` | Save onboarding step |
| POST | `/api/provider/onboarding/submit` | Submit for verification |
| CRUD | `/api/provider/services` | Manage services |
| CRUD | `/api/provider/availability` | Manage rules/exceptions |
| GET | `/api/provider/bookings` | Scoped bookings |
| POST | `/api/provider/bookings/[id]/accept` | Accept request |
| POST | `/api/provider/bookings/[id]/decline` | Decline request |
| POST | `/api/provider/bookings/[id]/reschedule` | Propose time |
| POST | `/api/provider/bookings/[id]/complete` | Complete |
| GET | `/api/provider/earnings` | Ledger summary |
| POST | `/api/provider/bank-account` | Add/verify payout account |

### 10.4 Admin API

Scoped to `/api/admin/*` with role and permission checks, pagination, filters, and audit logging:

- users, providers, verifications
- categories, cities/areas
- bookings, payments, refunds, payouts
- reviews, disputes
- commissions/settings
- audit logs and analytics

### 10.5 Webhooks

| Path | Source | Rules |
|---|---|---|
| `/api/webhooks/paystack` | Paystack | Verify signature, raw body, idempotency by event ID, return 200 quickly, process asynchronously if needed |
| `/api/webhooks/notifications` | SMS/email provider | Delivery status updates |

Webhook handlers must be idempotent and must never trust client-supplied status.

### 10.6 Response conventions

```ts
type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: { code: string; message: string; fields?: Record<string, string> } };
```

Stable error codes: `UNAUTHENTICATED`, `FORBIDDEN`, `VALIDATION_ERROR`, `NOT_FOUND`, `SLOT_UNAVAILABLE`, `HOLD_EXPIRED`, `PAYMENT_FAILED`, `CONFLICT`, `RATE_LIMITED`, `INTERNAL_ERROR`.

---

## 11. Payment architecture

### 11.1 Provider abstraction

```ts
interface PaymentProvider {
  initialize(input: InitializePaymentInput): Promise<InitializePaymentResult>;
  verify(reference: string): Promise<VerifiedPayment>;
  refund(input: RefundInput): Promise<RefundResult>;
  createRecipient(input: RecipientInput): Promise<RecipientResult>;
  transfer(input: TransferInput): Promise<TransferResult>;
  verifyWebhook(rawBody: string, signature: string): WebhookEvent;
}
```

Paystack implements this interface first.

### 11.2 Payment flow

```
Customer                Next.js Server                 Paystack
   │  POST /bookings/hold      │                          │
   │──────────────────────────►│  transaction + hold      │
   │◄──────────────────────────│  hold id + expiry        │
   │  POST /payments/initialize│                          │
   │──────────────────────────►│  create payment record   │
   │                           │─────────────────────────►│ initialize
   │◄──────────────────────────│  authorization_url       │
   │  redirect / inline checkout                          │
   │─────────────────────────────────────────────────────►│
   │                           │◄─────────────────────────│ webhook
   │                           │ verify signature+amount  │
   │                           │ idempotent event         │
   │                           │ transaction: payment     │
   │                           │ + booking confirmed      │
   │                           │ + ledger entries         │
   │                           │ + notification           │
   │◄──────────────────────────│ confirmed booking        │
```

### 11.3 Financial rules

- Commission rule is snapshotted at booking creation.
- `total = service price + travel fee − discount`.
- `deposit_due` is clamped to [0, total].
- On successful deposit payment: `amount_paid = deposit_due`, `balance_due = total − deposit_due`, `payment_status = deposit_paid`.
- On successful full payment: `amount_paid = total`, `balance_due = 0`, `payment_status = paid`.
- Platform revenue and provider payable are recorded in `ledger_entries`.
- Provider payout = sum of provider payable credits − refunds − adjustments − prior payouts.
- Refunds must reverse ledger entries and update payment/booking status.

### 11.4 Idempotency

- Booking creation: client-generated UUID or server idempotency key, unique in DB.
- Payment initialization: unique per booking/purpose while pending; return existing authorization if still valid.
- Webhooks: unique `provider_event_id`; repeated events return success without side effects.
- Payouts: unique provider transfer reference.

---

## 12. Search and discovery architecture

### 12.1 Launch approach

- PostgreSQL relational filters plus full-text search (`tsvector`) for names, services, categories, and descriptions.
- Geospatial distance using PostGIS or `earthdistance`/`cube`; store coordinates on locations and service areas.
- Denormalized read model/materialized view for provider cards if needed (`provider_search_view`), refreshed on relevant changes.
- Server-rendered search pages with filters in the URL for shareability and SEO.

### 12.2 Ranking

Initial relevance factors:
1. Text match quality
2. Verified status
3. Availability soonness
4. Rating and review volume (real only)
5. Distance/area match
6. Profile completeness
7. Commercial boost only if clearly labelled (avoid hidden ranking)

### 12.3 SEO

- Server-rendered category, city, area, and provider pages.
- Unique titles, descriptions, canonical URLs, Open Graph, and LocalBusiness/Service structured data.
- Sitemap generated from published providers/categories.
- `robots.txt` excludes account, booking, provider dashboard, and admin areas.

---

## 13. Notifications and background jobs

### 13.1 Domain events

Emit events such as:

- `booking.requested`
- `booking.accepted`
- `booking.declined`
- `booking.confirmed`
- `booking.cancelled`
- `booking.rescheduled`
- `booking.completed`
- `booking.no_show`
- `payment.succeeded`
- `payment.failed`
- `refund.succeeded`
- `payout.paid`
- `provider.verified`
- `provider.suspended`
- `review.published`

### 13.2 Delivery

- Store notification intent in `notifications`.
- Queue/worker sends via provider adapter.
- Retry with backoff; record delivery status.
- Respect preferences and consent.
- Never include full addresses or sensitive data in SMS/email previews.

### 13.3 Scheduled jobs

| Job | Frequency | Purpose |
|---|---|---|
| Expire holds | every minute | Release unpaid holds |
| Expire approval requests | every 5 minutes | Close stale requests |
| Send reminders | every 15 minutes | 24 h / 2 h reminders |
| Reconcile payments | hourly/daily | Find missed webhooks |
| Process payouts | daily/weekly | Approved provider payouts |
| Refresh search view | on change or every few minutes | Discovery freshness |
| Purge expired data | daily | Retention policy |

Use Vercel Cron with a `CRON_SECRET`, or Supabase scheduled functions where appropriate. Jobs must be idempotent.

---

## 14. Security architecture

### 14.1 Controls

- Server-side authorization on every mutation.
- RLS on all tables with default deny.
- No `service_role` key in client code; `server-only` import guard.
- Zod validation on all inputs; canonicalize and length-limit text.
- Parameterized queries via Supabase client; never interpolate SQL.
- CSRF protection for cookie-authenticated state changes (same-site cookies + origin checks).
- Rate limiting by IP/user/action (Upstash Redis or Vercel KV).
- Secure headers: CSP, HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, frame ancestors.
- File upload validation: allowed MIME types, size limits, image re-encoding, private buckets, signed URLs.
- Admin MFA and short session lifetimes for sensitive roles.
- PII masking in logs and admin lists; audit reveal actions.
- Secrets in environment only; rotate on exposure.
- Dependency scanning and pinned versions.
- Penetration/security review before public launch.

### 14.2 RLS test cases (minimum)

1. Customer cannot read another customer's booking.
2. Customer cannot update `profiles.role`.
3. Provider A cannot read Provider B's services, bookings, earnings, or verification documents.
4. Staff member cannot read unassigned location bookings.
5. Suspended provider cannot publish or accept bookings.
6. Public cannot read unpublished services, draft providers, verification docs, or customer addresses.
7. Admin-only tables reject non-admin reads/writes.
8. Service role is not reachable from any client bundle.

### 14.3 Webhook security

- Verify HMAC signature using the raw request body.
- Reject unknown event types safely.
- Validate amount/currency/reference against the expected payment.
- Store event before processing; process exactly once.
- Alert on signature failures and amount mismatches.

---

## 15. Observability and operations

### 15.1 Logging

- Structured JSON logs with `request_id`, `user_id` (hashed where appropriate), `route`, `action`, `duration_ms`, `result`.
- Never log secrets, full card data, full addresses, or raw verification documents.
- Centralize and retain per policy.

### 15.2 Metrics and alerts

- Booking success rate and payment success rate.
- Webhook processing lag and failures.
- Double-booking conflicts.
- Hold expiry rate.
- Search latency and error rate.
- Payout failures.
- Auth failures and rate-limit hits.
- Uptime and Core Web Vitals.

### 15.3 Runbooks

- Payment provider outage.
- Webhook backlog.
- Booking conflict incident.
- Refund/payout failure.
- Data breach response.
- Supabase outage/restore.
- Provider suspension/appeal.

---

## 16. Testing architecture

| Level | Tool | Scope |
|---|---|---|
| Static | TypeScript, ESLint (flat config) | Types, lint, unused code |
| Unit | Vitest | Pricing, deposits, commission, availability, state machine, validation |
| Component | React Testing Library | Forms, status labels, error/empty states, accessibility roles |
| Database | pgTAP or SQL test harness | Constraints, triggers, RLS, exclusion constraints |
| Integration | Vitest + local Supabase | Booking transactions, webhook idempotency, refunds |
| End-to-end | Playwright | Discovery → profile → slot → auth → payment (test mode) → confirmation |
| Security | RLS matrix tests, dependency audit, secret scan | Access control and leakage |
| Performance | Lighthouse CI / WebPageTest | Core Web Vitals budgets |
| Accessibility | axe + manual keyboard/screen-reader | WCAG 2.2 AA |

CI gate on every pull request: typecheck, lint, unit tests, database tests, build, secret scan, and (for relevant changes) end-to-end smoke tests.

---

## 17. Migration strategy from the current application

### 17.1 Preserve

- Landing page components and design tokens.
- `/book` interaction pattern as a UI prototype until replaced.
- Admin visual language.
- Supabase/Vercel foundation.

### 17.2 Replace/extend

1. Introduce new schema alongside the prototype tables via versioned migrations.
2. Backfill only real, approved data; never fabricate providers or reviews.
3. Move discovery reads from `discoverData.ts` to database-backed read models.
4. Build new server-authoritative booking and payment flows.
5. Switch `/book` to real provider/service/slot data behind a feature flag.
6. Retire legacy tables (`barbers`, `services`, `appointments`, `barber_availability`) only after data migration and verification.
7. Keep the old flow available in preview until the new flow passes acceptance tests.

### 17.3 Coexistence

- Use feature flags for new discovery/booking routes.
- Do not delete the existing landing page or visual booking experience prematurely.
- Do not run destructive migrations against production.
- Keep `supabase-schema.sql` as historical reference; new schema lives in `supabase/migrations/*.sql`.

---

## 18. Architecture decision records (summary)

| Decision | Choice | Reason |
|---|---|---|
| Monolith vs services | Modular monolith on Next.js | Team size, delivery speed, transactional consistency |
| Auth | Supabase Auth + SSR cookies | Existing platform, secure server sessions |
| Authorization | Server checks + RLS | Defence in depth |
| Money | Integer kobo + ledger | Accuracy and auditability |
| Payment | Paystack first | Nigerian coverage and marketplace support |
| Booking consistency | DB transaction + exclusion constraint | Prevent double bookings |
| Search | Postgres FTS + geo at launch | Simpler, adequate for Lagos pilot |
| Storage | Supabase Storage private buckets | Portfolios and KYC documents |
| Notifications | Provider adapters + queue | Resilience and channel flexibility |
| Hosting | Vercel | Existing and suitable |
| Testing | Vitest/Playwright/pgTAP | Full-stack confidence without over-engineering |

---

## 19. Known constraints and open architecture questions

1. **Paystack marketplace settlement model** must be confirmed: split payments vs collect-then-transfer. This affects payout timing, refunds, and ledger design.
2. **At-home launch scope** affects address verification, travel fees, safety, and coverage polygons.
3. **Provider verification depth** affects onboarding conversion and operations staffing.
4. **Staff permissions** for business accounts need product sign-off (can staff see customer phone numbers? set prices? request payouts?).
5. **Search infrastructure** may need a dedicated engine (Algolia/Meilisearch) once catalog size and filter complexity exceed Postgres comfort.
6. **Multi-currency** is not needed at launch but must not be precluded by schema.
7. **Realtime** updates (booking status, notifications) can use Supabase Realtime, but polling with revalidation is acceptable initially.
8. **Tax/VAT** treatment must be confirmed before payment ledger finalization.

---

## 20. Architecture acceptance criteria

This architecture is accepted when:

1. The existing working landing page remains intact and visually consistent.
2. New routes use server-side data access and do not expose secrets.
3. The new schema models providers, services, availability, bookings, payments, reviews, disputes, and audit.
4. RLS policies pass the security test matrix, including no role escalation.
5. Booking creation is transactional and prevents double bookings.
6. Payment confirmation is webhook-verified and idempotent.
7. Provider and admin permissions are enforced on the server.
8. CI runs typecheck, lint, tests, and build.
9. The Lagos pilot can operate with real providers, real availability, and real NGN payments.
10. The design language and mobile-first experience are preserved.
