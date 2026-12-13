# Barb Spa — Implementation Roadmap

**Document version:** 1.1  
**Status:** Phase 1 & Phase 2 foundation present on `feature/phase-2-security-foundation`; ready for Phase 3 approval  
**Baseline:** Phase 1 audit + Phase 2 security/auth/RLS foundation implemented locally; no production changes made  
**Delivery model:** modular monolith on Next.js + Supabase + Vercel

---

## 1. How to read this roadmap

Each phase has:

- **Goal** — the outcome, not a list of screens
- **Scope** — what is included
- **Dependencies** — what must exist first
- **Deliverables** — concrete artifacts
- **Acceptance criteria** — how completion is judged
- **Testing** — what must be automated/manual
- **Explicitly out of scope** — to prevent scope creep

Estimates are indicative ranges for a small product team (1–2 engineers plus design/operations support), not commitments. Phases may overlap where dependencies allow, but security and data foundations must land before booking and payments.

---

## 2. Phase map

| Phase | Name | Primary outcome | Indicative duration |
|---|---|---|---|
| 1 | Audit and foundation decisions | Shared understanding and approved plan | Complete |
| 2 | Security and platform foundation | Safe accounts, environments, CI, schema foundation | 1–2 weeks |
| 3 | Real supply and discovery | Database-backed providers, services, search, profiles | 2–3 weeks |
| 4 | Provider onboarding and dashboard core | Real providers can publish and manage supply | 2–3 weeks |
| 5 | Server-authoritative booking engine | Real availability, holds, requests, approvals | 2–3 weeks |
| 6 | Payments, deposits, and payouts | Verified NGN payments and financial records | 2–3 weeks |
| 7 | Admin operations | Verification, moderation, finance, disputes, audit | 2 weeks |
| 8 | Customer account, reviews, notifications | Complete post-booking experience and trust loop | 2 weeks |
| 9 | Lagos pilot hardening and launch | Controlled real transactions | 2 weeks |
| 10 | Expansion | New cities, markets, and scale | Ongoing |

Dependencies are strict for Phases 2–6. Admin and customer account work can proceed in parallel once the schema and booking states stabilize.

---

## 3. Phase 1 — Audit and foundation decisions (complete)

### Goal

Understand the existing application, document requirements and architecture, and obtain approval before major changes.

### Deliverables (completed)

- `BARB_SPA_PROJECT_AUDIT.md`
- `BARB_SPA_PRODUCT_REQUIREMENTS.md`
- `BARB_SPA_SYSTEM_ARCHITECTURE.md`
- `BARB_SPA_IMPLEMENTATION_ROADMAP.md`
- Dedicated Git branch `docs/phase-1-audit`
- Local verification: TypeScript passes; production build passes; lint failure documented
- No production deployment, database change, or payment transaction

### Acceptance criteria

1. Existing application inspected thoroughly. ✅
2. Architecture documented. ✅
3. Functionality classified as working/incomplete/broken/mocked. ✅
4. Product requirements documented. ✅
5. Target architecture documented. ✅
6. Roadmap documented. ✅
7. Critical risks and dependencies identified. ✅
8. Recommended next phase provided. ✅
9. Existing working features intact. ✅ (no application code changed)
10. No production deployment or production data changes. ✅

### Known Phase 1 limitations

- No access to the live Supabase project, so RLS recursion and actual production data state are inferred from SQL and code, not observed.
- No access to Vercel environment configuration; production Supabase connectivity is unconfirmed.
- No user research or provider interviews were conducted.
- Lighthouse/Core Web Vitals were not measured with a browser runner; findings are code-based.
- Payment provider account and legal policies are not yet available.

---

## 4. Phase 2 — Security and platform foundation

**Goal:** Make the application safe to hold real accounts and prepare a reliable engineering baseline.

**Indicative duration:** 1–2 weeks

### Scope

1. **Environment separation**
   - Create development, staging, and production Supabase projects (or confirmed isolation).
   - Configure Vercel environments and preview deployments.
   - Ensure no production data is used locally.
2. **Secret hygiene**
   - Remove `.env.local` from Git tracking and history.
   - Remove `next-env.d.ts` from tracking if generated; stop committing build artifacts.
   - Split Supabase clients into browser, server, and admin modules; add `server-only` guard to admin client.
   - Add secret scanning to CI.
3. **Authentication foundation**
   - Install and configure `@supabase/ssr`.
   - Add auth callback, session refresh middleware, logout, password reset.
   - Require email verification before booking/provider onboarding.
   - Add basic rate limiting for auth endpoints.
4. **Authorization foundation**
   - Replace recursive RLS policies with `SECURITY DEFINER` helper functions.
   - **Fix the `profiles` self-update privilege escalation** by preventing client updates to `role`, `status`, and privileged fields.
   - Add server-side permission helpers.
   - Add RLS tests for the critical matrix.
5. **Database foundation**
   - Set up versioned migrations (`supabase/migrations`).
   - Generate TypeScript database types.
   - Create core enums and identity tables (`profiles`, `customer_profiles`, `customer_addresses`).
   - Add `updated_at` triggers and standard indexes.
6. **Engineering baseline**
   - Replace broken `next lint` with ESLint flat config and a working `lint` script.
   - Add Prettier (or equivalent) and import ordering.
   - Add Vitest, React Testing Library, and a first test suite.
   - Add GitHub Actions: typecheck, lint, unit tests, build, secret scan.
   - Add Sentry (or equivalent) and structured logging.
   - Add security headers and CSP baseline.
   - Add `/api/health`.
7. **Documentation**
   - Update README to reflect the real product and setup.
   - Add `CONTRIBUTING.md`, environment setup, and migration workflow.
   - Add an architecture decision record for the security model.

### Dependencies

- Phase 1 approval.
- Access to Supabase/Vercel projects and ability to create environments.
- Decision on email/phone auth methods.

### Deliverables

- New auth/session implementation and protected route middleware.
- Fixed RLS policies + tests.
- Migration baseline and generated types.
- CI pipeline and lint/test scripts.
- Security headers and baseline monitoring.
- Updated contributor documentation.

### Acceptance criteria

1. A normal authenticated user cannot change their own role or status, proven by an automated test.
2. Public users cannot read private profiles, addresses, or privileged tables.
3. Provider/admin route access is enforced server-side, not only in the browser.
4. `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` all pass in CI.
5. No secret exists in Git; secret scanning passes.
6. `SUPABASE_SERVICE_ROLE_KEY` is not present in any client bundle.
7. Email verification and password reset work end to end.
8. Security headers are present on responses.
9. The existing landing page still builds and renders.

### Testing

- RLS matrix tests (customer/provider/admin/anonymous).
- Auth integration tests (signup, verify, login, reset, logout, expired session).
- Unit tests for permission helpers.
- CI pipeline dry run on a pull request.
- Manual browser check of landing page and auth flows.

### Out of scope

- Booking engine, payments, new marketplace pages.

---

## 5. Phase 3 — Real supply and discovery

**Goal:** Replace hardcoded marketplace content with real, approved provider data and a usable discovery experience.

**Indicative duration:** 2–3 weeks  
**Depends on:** Phase 2

### Scope

1. **Supply schema**
   - `providers`, `provider_members`, `provider_locations`, `provider_service_areas`, `provider_verifications`.
   - `service_categories`, `services`, `service_staff`.
   - `portfolio_media`.
   - Enums, constraints, indexes, and RLS.
2. **Category and location data**
   - Seed the launch taxonomy and Lagos areas as configuration (not fake providers).
   - Admin-managed city/area model.
3. **Public discovery API/read models**
   - Provider search with text, category, area, price, rating, provider type, mode, and availability filters.
   - Provider profile read model with services, portfolio, policies, and aggregate ratings.
   - Server-side pagination and caching/revalidation.
4. **Frontend**
   - Search results page with real cards, filters, sort, loading/empty/error states.
   - Category landing pages.
   - Provider profile page with services, portfolio, reviews placeholder (only real reviews), policies, and booking CTA.
   - Map/area context without exposing private addresses.
   - Preserve the Discover design language; reduce animation on transactional pages.
5. **SEO**
   - Metadata, canonical URLs, Open Graph, structured data, sitemap, robots.
6. **Image pipeline**
   - Move to `next/image` or an optimized image component.
   - Responsive sizes, lazy loading, dimensions, and approved remote image domains.
7. **Seed strategy**
   - Development seed data clearly marked as synthetic and never deployed to production.
   - No fabricated reviews or transactions.

### Dependencies

- Phase 2 auth/RLS.
- Approved launch categories and Lagos area list.
- At least a small set of real pilot providers for acceptance testing (or approved synthetic staging data for development only).

### Deliverables

- Migrations and seed scripts.
- Discovery APIs and pages.
- Provider profile page.
- Search/filter/sort implementation.
- SEO and image optimization.
- Component and E2E tests for discovery.

### Acceptance criteria

1. Discovery pages read from the database and contain zero hardcoded professionals, services, or prices.
2. A visitor can search by service, provider, category, and area and filter by mode, price, rating, and provider type.
3. A provider profile shows real services, NGN prices, photos, policies, and aggregate rating only when real reviews exist.
4. Unpublished or unapproved providers/services never appear publicly.
5. Search and profile pages are server-rendered and indexable.
6. Mobile layout is usable at 360 px width.
7. Core Web Vitals targets are met on a representative mobile profile page (lab measurement at minimum).
8. Empty/error/loading states are present and accessible.

### Testing

- API integration tests for filters, pagination, and visibility rules.
- RLS tests for unpublished data.
- Component tests for search filters and profile cards.
- Playwright discovery journey.
- Lighthouse CI on search and profile pages.
- Manual keyboard and screen-reader check.

### Out of scope

- Booking/payment actions; the CTA may lead to a coming-soon or provider contact state until Phase 5.

---

## 6. Phase 4 — Provider onboarding and dashboard core

**Goal:** Let real independent professionals and businesses join, complete verification, publish services, and manage availability.

**Indicative duration:** 2–3 weeks  
**Depends on:** Phase 2, Phase 3 schema

### Scope

1. **Onboarding wizard**
   - Provider type, identity/business details, categories, locations, service areas, services/prices, availability, portfolio, verification documents, payout placeholder, policies.
   - Draft save/resume.
   - Submission and status tracking.
2. **Provider dashboard**
   - Overview: profile completeness, verification status, upcoming bookings placeholder, earnings placeholder.
   - Profile and portfolio management.
   - Service CRUD with in-store/at-home prices, durations, buffers, deposits, booking mode, cancellation policy.
   - Availability rules, exceptions, time blocks.
   - Business staff invitations and assignments (minimum viable).
   - Multiple locations (schema-ready; UI can start with one and add more).
   - Notification preferences.
3. **Media**
   - Private verification bucket and public/approved portfolio bucket.
   - Upload validation, image processing, moderation status.
4. **Provider permissions**
   - Owner/manager/staff scoping.
   - Server checks on every provider route.
5. **Provider read models**
   - Public profile preview from the dashboard before submission.

### Dependencies

- Phase 2 auth/roles.
- Phase 3 schema and categories/locations.
- Verification requirements from operations.
- Storage bucket configuration.

### Deliverables

- Onboarding flow with validation and draft persistence.
- Provider dashboard shell and core screens.
- Service/availability/location/staff management.
- Upload pipeline and moderation states.
- Provider permission tests.

### Acceptance criteria

1. An independent professional and a business can both complete onboarding.
2. A provider cannot publish or accept bookings until approved.
3. Services require valid price, duration, category, and availability before publishing.
4. Availability rules and exceptions affect the public profile's stated availability.
5. Provider A cannot view or modify Provider B's data, proven by tests.
6. Staff members see only their assigned scope.
7. Portfolio images are validated, moderated, and served through approved URLs.
8. The provider can preview exactly what customers will see.

### Testing

- Onboarding E2E for both provider types.
- RLS/authorization tests for cross-provider access.
- Validation tests for service pricing/deposits.
- Upload security tests (type, size, malicious file names).
- Accessibility check of multi-step forms.

### Out of scope

- Real booking acceptance, earnings, and payouts (Phase 5–6); dashboard can show honest placeholders.

---

## 7. Phase 5 — Server-authoritative booking engine

**Goal:** Deliver correct, concurrency-safe instant booking and provider-approval booking without payments yet (payment integration follows immediately).

**Indicative duration:** 2–3 weeks  
**Depends on:** Phase 3, Phase 4

### Scope

1. **Availability engine**
   - Rules, exceptions, blocks, buffers, travel time, minimum notice, horizon.
   - Staff/resource assignment.
   - At-home coverage and travel validation.
2. **Booking creation**
   - `bookings`, `booking_status_history`, `slot_holds`.
   - Transactional hold creation with advisory lock and/or exclusion constraint.
   - Idempotency keys.
   - Hold expiry job.
3. **Approval flow**
   - Request creation, provider accept/decline/propose time, expiry, customer response.
   - Correct status labels: requested/held/approved-pending-payment are never "confirmed".
4. **Customer booking UI**
   - Real provider → service → mode → location/address → staff → date → slot.
   - Login at hold/request point; prefill profile.
   - Price breakdown (without payment processing in this phase; payment disabled behind a flag).
   - Booking detail page and status timeline.
5. **Provider booking UI**
   - Calendar/list, request actions, reschedule, complete, no-show, cancellation with reason.
   - Status history.
6. **Cancellation/reschedule rules**
   - Policy snapshot and server-side computation.
   - History preservation.
7. **Scheduled jobs**
   - Expire holds/requests, release slots.
8. **Notifications (booking events only)**
   - In-app + email stubs or real email if provider is ready; avoid blocking booking on delivery.

### Dependencies

- Phase 4 approved providers/services/availability.
- Decision on whether approval requests hold slots.
- Cancellation policy definitions.
- Email provider for notifications (can be stubbed with in-app only, but not fake "sent" status).

### Deliverables

- Availability API.
- Booking domain service and state machine.
- Hold expiry and reschedule services.
- Customer and provider booking pages.
- Database exclusion constraint and concurrency tests.
- Booking notification events.

### Acceptance criteria

1. Two simultaneous requests for the same slot cannot both become active; one receives a clear conflict.
2. Held slots expire and become available again.
3. An instant booking is not labelled confirmed until payment succeeds (payment gate can be simulated in test mode only, never in production).
4. An approval request moves through requested → accepted/declined/proposed time → payment-pending → confirmed/expired with history.
5. Provider cannot accept a request for a slot that has become unavailable, without an explicit conflict resolution.
6. Reschedule preserves the original booking until the new slot is confirmed.
7. Cancellation follows the snapshotted policy and records actor/reason.
8. Customer and provider see only their own bookings.
9. All timestamps display correctly in Africa/Lagos.

### Testing

- Unit tests for availability generation and policy calculations.
- Concurrency integration tests (parallel holds/bookings).
- State-machine transition tests including invalid transitions.
- RLS tests for booking access.
- Playwright instant and approval journeys (payment mocked only in test environment).
- Job tests for hold expiry.

### Out of scope

- Real money movement, commissions, payouts (Phase 6).

---

## 8. Phase 6 — Payments, deposits, and payouts

**Goal:** Accept verified NGN payments, record commissions, and pay providers correctly.

**Indicative duration:** 2–3 weeks  
**Depends on:** Phase 5, Paystack merchant account and credentials

### Scope

1. **Payment provider integration**
   - Server-only Paystack client.
   - Payment initialization with idempotency.
   - Webhook route with signature verification and raw body handling.
   - Server-to-server verification.
   - Test-mode end-to-end flow.
2. **Payment records and ledger**
   - `payments`, `payment_events`, `refunds`, `platform_fee_rules`, `ledger_entries`, `payouts`, `provider_bank_accounts`.
   - Deposit/full/balance payments.
   - Commission snapshot and provider net.
3. **Checkout UI**
   - Transparent NGN breakdown, deposit/balance, Paystack checkout, pending/failed/success states.
   - Webhook-confirmed confirmation page; never trust redirect.
   - Receipts.
4. **Refunds**
   - Admin-initiated and policy-driven refunds.
   - Full/partial, ledger reversal, notifications.
5. **Payouts**
   - Provider bank account verification.
   - Earnings dashboard with ledger explanation.
   - Manual payout workflow first; automate when reconciled.
6. **Reconciliation**
   - Scheduled job to reconcile Paystack transactions with local records.
   - Alert on mismatches.
7. **Security**
   - Amount/currency checks, replay protection, duplicate charge detection.
   - No card data stored.

### Dependencies

- Approved commission/deposit/refund policies.
- Paystack business account, test and live keys, webhook secret, settlement details.
- Finance/operations process for refunds and payouts.

### Deliverables

- Payment and payout services.
- Webhook and reconciliation jobs.
- Checkout and payment status UI.
- Finance ledger and provider earnings.
- Refund workflow.
- Payment security and failure tests.

### Acceptance criteria

1. A customer can pay a deposit or full amount in NGN using supported Paystack channels.
2. Booking becomes confirmed only after a verified webhook/server verification with matching amount/currency/reference.
3. A browser redirect alone never confirms a booking.
4. Duplicate webhooks and duplicate submissions produce exactly one payment and one confirmation.
5. Failed/abandoned payments release the hold and show a recoverable state.
6. Commission and provider net are recorded correctly in the ledger.
7. Refunds update payment/booking status and ledger, with audit.
8. Provider earnings reconcile to ledger and payouts.
9. No card data is stored or logged.
10. Test-mode payment E2E passes; live mode is exercised only in the controlled pilot.

### Testing

- Unit tests for pricing, deposit clamping, commission, ledger balance.
- Integration tests with Paystack test mode and signed webhook fixtures.
- Idempotency/replay tests.
- Refund and payout tests.
- Security tests for signature and amount mismatch.
- Manual finance reconciliation checklist.

### Out of scope

- Multi-currency, international payouts, installment financing.

---

## 9. Phase 7 — Admin operations

**Goal:** Give the platform team the tools to run a trustworthy marketplace.

**Indicative duration:** 2 weeks  
**Depends on:** Phase 3–6

### Scope

1. Admin authentication with MFA and least-privilege roles.
2. Provider verification queue and document review.
3. User search, suspension/reactivation with reason.
4. Category, city/area, and commission management.
5. Booking search and intervention with audit.
6. Payment/refund/payout views and reconciliation.
7. Review and portfolio moderation.
8. Dispute workflow with evidence and resolution.
9. Admin activity log (immutable) and analytics dashboard.
10. Replace the broken settings link with a real settings page.
11. Mobile-usable admin layout.

### Dependencies

- Stable booking and payment data.
- Operations SOPs and permission matrix.
- Legal/policy content.

### Deliverables

- Admin routes and server APIs.
- Verification, moderation, finance, dispute, and audit screens.
- Analytics queries.
- Admin permission and audit tests.

### Acceptance criteria

1. Only authorized admins can verify providers, issue refunds, suspend accounts, or change commissions.
2. Every sensitive admin action is recorded with actor, reason, and before/after where applicable.
3. A provider cannot be approved without required verification.
4. Refunds and payouts are reconciled and auditable.
5. Disputes move through a defined lifecycle with evidence.
6. Admin screens work on mobile and meet accessibility basics.
7. The settings page exists and is functional.

### Testing

- Permission matrix tests.
- Audit-log tests (append-only, complete).
- Refund/dispute workflow E2E.
- Admin responsive checks.

### Out of scope

- Advanced BI, automated fraud ML, multi-team admin hierarchies.

---

## 10. Phase 8 — Customer account, reviews, and notifications

**Goal:** Complete the post-booking loop and build trust.

**Indicative duration:** 2 weeks  
**Depends on:** Phase 5–7

### Scope

1. Customer account: bookings, payment history, receipts, favourites, addresses, profile, notification preferences, data request/deletion.
2. Cancellation/reschedule self-service with policy and refunds.
3. Rebooking.
4. Verified reviews after completion, provider replies, moderation, rating aggregation.
5. Notification system:
   - In-app, email, SMS/WhatsApp.
   - Templates, retries, preferences, consent.
   - Reminders and review requests.
6. Support/dispute entry point from a booking.
7. Empty/error/loading states throughout.
8. Accessibility and mobile polish.

### Dependencies

- Phase 6 payments for receipts/refunds.
- Phase 7 moderation.
- Notification provider accounts and approved templates.

### Deliverables

- Account area.
- Review and moderation flow.
- Notification worker/templates/preferences.
- Support entry point.

### Acceptance criteria

1. A customer can view and manage all bookings and payments.
2. Cancellation/refund amounts match policy and server records.
3. Only completed booking customers can review; one review per booking.
4. Rating aggregates update correctly and only from published reviews.
5. Critical events send the correct channel notifications; failures are visible and retryable.
6. Customers can opt out of non-transactional messages.
7. Account pages are accessible and mobile-first.

### Testing

- Review eligibility tests.
- Notification contract and retry tests.
- Cancellation/refund E2E.
- Accessibility and mobile checks.

---

## 11. Phase 9 — Lagos pilot hardening and launch

**Goal:** Operate a controlled, real-money pilot with a small cohort and prove the marketplace works.

**Indicative duration:** 2 weeks  
**Depends on:** Phases 2–8, legal/operations readiness

### Scope

1. Security review and penetration test.
2. Load and concurrency testing of booking/payment.
3. Backup/restore drill and incident runbooks.
4. Performance optimization and Core Web Vitals validation.
5. Accessibility audit and fixes.
6. Legal pages, policies, provider agreement, support processes.
7. Real pilot onboarding:
   - Small number of verified providers across launch categories.
   - Real services, prices, photos, availability.
   - No fake reviews or bookings.
8. Operations:
   - Verification SLA, support hours, refund/dispute handling.
   - Payment reconciliation and payout schedule.
   - Monitoring/alerting and on-call contact.
9. Feature flags and rollback plan.
10. Controlled launch by area/category.
11. Post-launch review with metrics.

### Dependencies

- Real providers and verification capacity.
- Live Paystack account and settlement setup.
- Legal sign-off.
- Support staff and escalation path.

### Deliverables

- Launch checklist and sign-off.
- Verified pilot supply.
- Monitoring dashboards and alerts.
- Incident runbooks.
- Legal/policy pages.
- Pilot metrics report.

### Acceptance criteria

1. At least the agreed pilot number of real providers are verified and bookable.
2. A real customer can complete discovery → booking → deposit/full payment → confirmation → service → review.
3. Zero double bookings in concurrency tests and pilot monitoring.
4. Payment reconciliation has no unexplained exceptions.
5. Refund and provider cancellation paths work.
6. Core Web Vitals and accessibility targets pass.
7. Backups restore successfully in a drill.
8. Support and dispute SLAs are operating.
9. Rollback plan is tested.
10. No fabricated marketplace data exists in production.

### Testing

- Full E2E in staging with Paystack test mode.
- Controlled live pilot transactions with real consent.
- Load test at expected pilot concurrency plus headroom.
- Security penetration test remediation verification.
- Disaster recovery drill.

---

## 12. Phase 10 — Expansion

**Goal:** Grow beyond the Lagos pilot without re-architecting.

### Scope

- Additional Nigerian cities (Abuja, Port Harcourt, Ibadan).
- City/area onboarding and local supply operations.
- Multi-currency readiness (if expanding beyond Nigeria).
- Additional payment providers.
- Advanced search/ranking and recommendations.
- Provider performance tools.
- Business multi-location/staff refinement.
- Loyalty/referrals only if they support transactions.
- Native apps only if data justifies them.
- Localization and additional languages.

### Acceptance criteria

- A new city can be launched by configuration and operations, without code forks.
- Currency/timezone abstractions hold.
- Payment provider abstraction supports a second provider.
- Search scales to the target catalog size.
- Unit economics and support capacity are validated per market.

---

## 13. Cross-phase engineering requirements

These apply to every phase:

1. **Server-side validation** for every input.
2. **Authorization tests** for every new table and endpoint.
3. **Loading, empty, error, and success states** for every user flow.
4. **Mobile-first responsive verification** at 360 px, 768 px, and desktop.
5. **Accessibility checks** for new UI (keyboard, focus, labels, contrast).
6. **No fabricated data** in production.
7. **No secrets in Git.**
8. **No production data in non-production environments.**
9. **Migrations only** — no manual schema drift.
10. **Feature flags** for risky rollout.
11. **Audit events** for sensitive actions.
12. **Documentation updates** with each phase.
13. **Definition of done:** code + tests + docs + monitoring + rollback consideration.

---

## 14. Critical path and dependencies

```
Phase 2 Security/Foundation
        │
        ▼
Phase 3 Supply + Discovery ──────┐
        │                        │
        ▼                        │
Phase 4 Provider Onboarding      │
        │                        │
        ▼                        │
Phase 5 Booking Engine           │
        │                        │
        ▼                        │
Phase 6 Payments + Payouts ──────┤
        │                        │
        ├──────────► Phase 7 Admin Operations
        │                        │
        └──────────► Phase 8 Customer/Reviews/Notifications
                                 │
                                 ▼
                        Phase 9 Pilot Launch
                                 │
                                 ▼
                          Phase 10 Expansion
```

**Hard blockers before Phase 5:** Phase 2 security fixes and Phase 3/4 approved supply data.  
**Hard blockers before Phase 6:** Paystack account, commission/deposit/refund decisions, Phase 5 booking states.  
**Hard blockers before Phase 9:** legal policies, verification operations, support, live payment account, backups.

---

## 15. Resource and role assumptions

| Role | Responsibility |
|---|---|
| Technical lead / senior engineer | Architecture, security, booking/payment correctness, reviews |
| Full-stack engineer | Discovery, provider dashboard, admin, integrations |
| Product designer | Marketplace UX, accessibility, design system evolution |
| Product owner | Scope, pricing/commission, policies, priorities |
| Operations lead | Provider verification, support, disputes, pilot supply |
| Finance | Reconciliation, refunds, payouts, tax |
| Legal/Compliance | Terms, privacy, provider agreement, NDPR |
| QA (can be shared) | Test plans, regression, accessibility, pilot readiness |

A single engineer can execute Phases 2–3, but Phases 5–6 and the pilot require careful review and operational support.

---

## 16. Launch gates

The product must not accept real payments until all of the following are true:

- [ ] Privilege escalation fixed and RLS matrix tests pass.
- [ ] Server-side authorization on all mutations.
- [ ] Payment webhook verification and idempotency proven.
- [ ] Double-booking prevention proven under concurrency.
- [ ] Refund and cancellation policies implemented and tested.
- [ ] Provider verification workflow operational.
- [ ] Legal pages and agreements published.
- [ ] Support and dispute process staffed.
- [ ] Backups and restore drill completed.
- [ ] Monitoring and alerts active.
- [ ] Real pilot supply onboarded and approved.
- [ ] No fabricated providers, reviews, or transactions.
- [ ] Mobile, accessibility, and performance checks passed.
- [ ] Rollback plan documented and tested.

---

## 17. Phase 1 acceptance status

| Criterion | Status | Evidence |
|---|---|---|
| Existing application inspected | Met | Full source, schema, config, Git, live site reviewed |
| Architecture documented | Met | `BARB_SPA_PROJECT_AUDIT.md` §3 |
| Functionality classified | Met | Audit §5 |
| Product requirements documented | Met | `BARB_SPA_PRODUCT_REQUIREMENTS.md` |
| System architecture documented | Met | `BARB_SPA_SYSTEM_ARCHITECTURE.md` |
| Roadmap documented | Met | This document |
| Critical risks/dependencies identified | Met | Audit §14 |
| Recommended next phase provided | Met | Phase 2 below |
| Existing working features intact | Met | No application code modified |
| No production deployment/data change | Met | Local-only audit; no deploy or DB access |

**Phase 1 status: complete, pending stakeholder approval.**

---

## 18. Recommended next phase

### Execute Phase 2 — Security and platform foundation

**Why first:** The current `profiles` policy allows any authenticated user to make themselves an admin. Until that is fixed, no real account, provider, booking, or payment can be trusted. The application also lacks server-side authorization, versioned migrations, working lint, tests, and CI. These are prerequisites for every later phase.

**Immediate Phase 2 work order:**

1. Create development/staging/production environment separation and document access.
2. Remove `.env.local` from tracking/history and split Supabase browser/server/admin clients.
3. Fix the `profiles` role-escalation policy and recursive RLS patterns; add security-definer helpers and RLS tests.
4. Add `@supabase/ssr`, auth callback, middleware session refresh, email verification, and password reset.
5. Establish `supabase/migrations`, generate database types, and create the identity foundation.
6. Replace the broken lint script, add Vitest + Playwright, and wire GitHub Actions (typecheck, lint, test, build, secret scan).
7. Add security headers, error tracking, `/api/health`, and updated README/setup docs.
8. Re-verify that the existing landing page and visual booking prototype still build and render unchanged.

**Phase 2 exit demo:** A new user can sign up, verify email, log in, and access only their permitted area; an automated RLS test proves they cannot promote themselves to admin or read another user's data; CI is green; the landing page is visually unchanged.

**Do not start Phase 3 or payments until Phase 2 exit criteria are met.**

---

## 19. Change control

- Any change to scope, commission, deposits, cancellation policy, or launch geography requires product-owner approval.
- Any migration affecting production requires review, backup, and rollback plan.
- Any new third-party integration requires a security and data-processing review.
- Any deviation from this roadmap should be recorded as an architecture decision record with rationale.
