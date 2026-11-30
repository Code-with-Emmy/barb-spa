# Barb Spa — Product Requirements

**Document version:** 1.0  
**Status:** Phase 1 baseline for approval  
**Market:** Nigeria first, launching in Lagos  
**Business model:** Transaction-focused beauty and personal-care booking marketplace  
**Currency:** Nigerian Naira (NGN, ₦)  
**Primary timezone:** Africa/Lagos (UTC+1)

---

## 1. Product vision

Barb Spa is the trusted way to discover, compare, book, and pay for beauty and personal-care services in Nigeria.

Customers should be able to find the right professional for their hair, skin, nails, body, or makeup needs, understand the real price, see genuine availability, and secure an appointment in a few taps — at a salon, barbershop, spa, or at home.

Providers — whether established businesses or independent professionals — should be able to present their work credibly, manage their calendar, accept or decline requests, and get paid reliably.

The platform earns through marketplace transactions, not subscriptions. It is not a salon-management system, a social network, a classifieds board, a product store, or a delivery company.

---

## 2. Product principles

1. **Transaction first.** Every discovery surface should lead to a real, payable appointment.
2. **Trust is visible.** Verified providers, honest prices, genuine reviews, clear policies, and secure payments.
3. **Mobile-first, network-aware.** The primary customer is on a phone, often on metered or unstable data.
4. **Server-authoritative.** Availability, pricing, approvals, payments, and permissions are decided by the server.
5. **No fake supply.** No fabricated providers, reviews, ratings, bookings, or transactions.
6. **Both sides of supply.** Businesses and independent professionals are first-class participants.
7. **Local reality.** Naira pricing, Lagos locations, local payment methods, local phone formats, and local support expectations.
8. **Expandable by design.** Cities, countries, currencies, and languages can be added without re-architecting.

---

## 3. Scope

### 3.1 In scope for the marketplace

- Barbershops and independent barbers
- Hair salons and hairstylists
- Spas and skincare professionals
- Nail technicians and nail salons
- Massage therapists
- Makeup artists
- Lash and brow professionals
- Other approved beauty and personal-care specialists
- In-store and at-home services
- Instant booking and provider-approval booking
- Deposits and full online payments
- Provider profiles, portfolios, services, availability, and coverage
- Customer accounts, bookings, favourites, reviews, and rebooking
- Provider dashboard for independent professionals and businesses
- Business staff and multiple locations (progressive delivery)
- Admin verification, moderation, finance, disputes, and audit
- Notifications by email and SMS/WhatsApp
- Lagos launch, with multi-city expansion

### 3.2 Out of scope for the initial product

- Beauty product retail or e-commerce
- Salon management/SaaS features such as inventory, POS, payroll, or commission payroll for staff
- Social feed, following, likes, or direct messaging between customers
- Classified ads or job boards
- Delivery or logistics
- Medical diagnosis or clinical treatment claims
- Crypto payments
- International payments at launch
- Provider subscription plans at launch

---

## 4. Users and roles

| Role | Description | Primary goals |
|---|---|---|
| **Visitor** | Unauthenticated browser | Discover providers, services, prices, locations, and availability |
| **Customer** | Authenticated consumer | Book, pay, manage appointments, review, save, rebook |
| **Independent professional** | Individual provider | Offer services, manage calendar, accept requests, get paid |
| **Business owner** | Owner/manager of an establishment | Manage business profile, locations, staff, services, payouts |
| **Business staff** | Employee/commission professional | View assigned calendar, manage own availability and appointments |
| **Admin** | Platform operations | Verify supply, moderate content, manage bookings/payments/disputes, configure commissions |
| **Support agent** (optional phase) | Limited admin | Assist customers/providers without full financial or role access |
| **Finance admin** (optional phase) | Restricted admin | Reconcile payments, refunds, and payouts |

### 4.1 Permission principles

- Customers see only their own bookings, payments, reviews, and personal data.
- Providers see only their own business, staff, services, availability, bookings, earnings, and payouts.
- Business staff see only assigned locations/appointments and their own schedule.
- Admins act through explicit, audited permissions. Financial actions require a separate permission from content moderation.
- Public data is limited to approved, published profiles and services.
- All permissions are enforced on the server and reinforced by database RLS.

---

## 5. Launch taxonomy

### 5.1 Categories

Categories must be hierarchical and admin-managed. Initial top-level taxonomy:

1. **Barbering**
   - Haircuts, fades, beard grooming, shaves, kids' cuts
2. **Hair**
   - Styling, braids, locs, weaving, colour, treatments, bridal hair
3. **Spa & Wellness**
   - Massage, facials, body treatments, holistic therapies
4. **Skin Care**
   - Facials, acne care, peels (non-medical), grooming
5. **Nails**
   - Manicure, pedicure, gel, nail art, extensions
6. **Makeup**
   - Everyday, bridal, editorial, event makeup
7. **Lashes & Brows**
   - Lash extensions, lifts, tinting, brow shaping, microblading (where licensed)
8. **Other approved personal care**
   - Waxing, threading, grooming, and similar services approved by admin

Each category should support display name, slug, description, icon/image, parent category, sort order, active flag, and SEO metadata.

### 5.2 Service attributes

Every service must define:

- Provider and (optionally) business location
- Category and subcategory
- Name and description
- Duration in minutes
- Buffer before/after (cleanup/travel)
- In-store price and at-home price (may be equal)
- Currency (NGN at launch)
- Deposit rule: none, fixed amount, or percentage
- Booking mode: instant or approval required
- Cancellation policy
- Active/published state
- Preparation notes and aftercare (optional)
- Staff eligibility (for businesses)

---

## 6. Customer requirements

### 6.1 Discovery without registration

**CUS-DISC-001 — Browse anonymously**  
Visitors must browse categories, search results, provider profiles, services, prices, portfolio images, ratings, and public availability without creating an account.

**CUS-DISC-002 — Search**  
Visitors must search by service, provider name, business name, category, city, area, and keyword. Search must tolerate common spelling variants and partial terms.

**CUS-DISC-003 — Location**  
Visitors must select a city and area (launch: Lagos and its LGAs/neighbourhoods), use device location with permission, or search a landmark. Results must show distance or area.

**CUS-DISC-004 — Filters**  
Visitors must filter by:
- Category and service
- In-store, at-home, or both
- Price range
- Minimum rating
- Availability date/time
- Provider type (business or independent)
- Verified only
- Distance/area
- Instant booking available

**CUS-DISC-005 — Sort**  
Visitors must sort by relevance, rating, price, distance, soonest availability, and popularity.

**CUS-DISC-006 — Cards**  
Each result card must show a real provider image, name, provider type, primary area, starting price, rating and review count (only when real), next available slot, verification badge, and service modes.

**CUS-DISC-007 — Empty and error states**  
Search must provide helpful empty states with filter reset, nearby alternatives, and clear error/retry states.

### 6.2 Provider profile

**CUS-PRO-001** — View a public profile with bio, provider type, verification status, areas served, languages, amenities, policies, portfolio, services, prices, ratings, and reviews.

**CUS-PRO-002** — See in-store location(s) with map/area context and at-home coverage areas. Exact customer addresses must never be exposed publicly.

**CUS-PRO-003** — See service-level details: description, duration, price, deposit, booking mode, cancellation policy, and whether it is available at home.

**CUS-PRO-004** — View a portfolio gallery with captions and service links; report inappropriate media.

**CUS-PRO-005** — Compare up to three providers or services side by side on price, rating, distance, next availability, and policies.

**CUS-PRO-006** — Save/favourite a provider; require login at the point of saving.

**CUS-PRO-007** — Share a profile via link/WhatsApp with correct Open Graph metadata.

### 6.3 Availability and booking

**CUS-BOOK-001** — Select a service, service mode (in-store/at-home), location or address, staff member where applicable, date, and time.

**CUS-BOOK-002** — Availability must be real: derived from provider schedules, exceptions, existing bookings, buffers, staff assignment, and travel rules.

**CUS-BOOK-003** — The customer must never see a slot that cannot be booked.

**CUS-BOOK-004** — Show timezone-aware times in Africa/Lagos and the provider's local time.

**CUS-BOOK-005** — Show a transparent price breakdown before payment:
- Service price
- At-home/travel fee (if any)
- Deposit due now
- Balance due later
- Platform fee if customer-facing (normally built into price)
- Cancellation terms

**CUS-BOOK-006 — Instant booking**  
For instant-book services, selecting a slot must create a temporary hold, collect required customer details, initialize payment if a deposit/full payment is required, and confirm only after verified payment.

**CUS-BOOK-007 — Approval booking**  
For approval services, the customer submits a request with no confirmed slot claim. The provider must accept, decline, or propose another time. The customer must pay only after acceptance. A pending request must never be labelled "confirmed".

**CUS-BOOK-008 — Authentication timing**  
Browsing, configuring, and viewing availability must not require login. Login/registration is required at the point of holding a slot or submitting a request.

**CUS-BOOK-009 — Guest details**  
The customer must provide or confirm full name, phone number, email, service address (for at-home), and optional notes. Phone must support Nigerian formats and international numbers.

**CUS-BOOK-010 — Duplicate protection**  
The UI must prevent accidental double submission and must reconcile with the server's idempotent booking response.

**CUS-BOOK-011 — Expiry**  
A held slot must expire if payment is not verified within the configured window (e.g., 10–15 minutes). The customer must see a countdown and a clear expired state.

**CUS-BOOK-012 — Confirmation**  
Only after server-verified payment (or an explicit pay-later rule approved by the platform) may the booking display "Confirmed". The confirmation must include provider, service, date/time, mode, address/location, amount paid, balance, and cancellation policy.

**CUS-BOOK-013 — Pay later**  
If the platform enables pay-after-service for selected providers, the booking must still be explicitly "Confirmed — payment due at visit" and the provider must accept the credit risk. This is not a substitute for deposit-enabled booking.

### 6.4 Customer account

**CUS-ACC-001** — View upcoming, pending, completed, cancelled, and no-show bookings.

**CUS-ACC-002** — Open a booking to see status history, payment records, receipts, provider contact (as permitted), address, and policy snapshot.

**CUS-ACC-003** — Cancel according to the policy; show refund amount before confirmation and process it server-side.

**CUS-ACC-004** — Request reschedule; provider approval or instant rebooking per policy. Never overwrite the original booking without a history record.

**CUS-ACC-005** — Rebook a previous service with pre-filled selections.

**CUS-ACC-006** — Manage profile, phone, email, password, notification preferences, and saved addresses.

**CUS-ACC-007** — View favourite providers.

**CUS-ACC-008** — Download/request personal data and request account deletion subject to legal retention.

### 6.5 Reviews

**CUS-REV-001** — Only customers with a completed, paid booking may review that booking.

**CUS-REV-002** — One review per booking; editable for a limited period; provider may post one public reply.

**CUS-REV-003** — Reviews include rating (1–5), optional category ratings, text, and optional photos.

**CUS-REV-004** — Moderation must remove abuse, spam, personal data, and conflicts of interest without suppressing legitimate negative feedback.

**CUS-REV-005** — Display "verified booking" status and the service/date context.

### 6.6 Notifications

Customers must receive transactional notifications for:
- Booking request received
- Booking accepted/declined/time proposed
- Payment successful/failed
- Booking confirmed
- Reminder (e.g., 24 hours and 2 hours before)
- Reschedule/cancellation
- Refund initiated/completed
- Review request after completion

Channels: in-app, email, and SMS/WhatsApp where consent and provider support exist.

### 6.7 Support and disputes

- Customers must be able to report a problem from a booking.
- A dispute must capture reason, description, evidence, desired resolution, and status.
- Support must see the full booking, payment, and communication context.
- Resolution actions must be audited.

---

## 7. Provider requirements

### 7.1 Account types

**Provider type 1 — Independent professional**  
An individual offering services, possibly at a salon/chair rental or at customer locations.

**Provider type 2 — Business/establishment**  
A registered or operating business with one or more locations and staff.

Both must be able to register. The platform must not require a formal company registration to onboard an independent professional, but verification requirements must be explicit and consistent.

### 7.2 Registration and verification

**PRO-ONB-001** — Sign up with email/password or phone OTP, then choose "Offer services".

**PRO-ONB-002** — Complete a guided onboarding wizard:
1. Provider type
2. Business/legal name and display name
3. Category selection
4. Service area(s) and locations
5. In-store and/or at-home capability
6. Services, durations, prices, deposits, booking mode
7. Availability
8. Portfolio (minimum quality/count)
9. Identity/business verification documents
10. Payout details
11. Policies and agreement acceptance
12. Submit for review

**PRO-ONB-003** — Save drafts and resume onboarding.

**PRO-ONB-004** — Show clear status: draft, submitted, under review, changes requested, approved, rejected, suspended.

**PRO-ONB-005** — Providers must not appear publicly or accept bookings until approved.

**PRO-ONB-006** — Verification records must be private, access-controlled, and retained according to policy.

**PRO-ONB-007** — Re-verification triggers: legal name change, payout account change, serious dispute, or periodic review.

### 7.3 Profile management

**PRO-PRO-001** — Edit public profile: display name, bio, categories, languages, amenities, policies, profile/cover media, portfolio.

**PRO-PRO-002** — Manage locations: address, area, city, state, map pin, opening hours, contact visibility.

**PRO-PRO-003** — Manage at-home coverage: areas, radius or polygon, travel fee rules, minimum booking value, travel buffer.

**PRO-PRO-004** — Business accounts manage staff: invite, assign role (owner/manager/staff), assign services/locations, deactivate.

**PRO-PRO-005** — Business accounts manage multiple locations (progressive; schema must support from day one).

**PRO-PRO-006** — Upload portfolio media with captions, reorder, delete, and moderation status.

### 7.4 Services and pricing

**PRO-SVC-001** — Create/edit/archive services with category, name, description, duration, buffer, prices, deposit, booking mode, and cancellation policy.

**PRO-SVC-002** — Set separate in-store and at-home prices and travel fees.

**PRO-SVC-003** — Assign services to staff members and locations.

**PRO-SVC-004** — Bulk update prices and availability where safe.

**PRO-SVC-005** — Preview the customer-facing service card before publishing.

**PRO-SVC-006** — Cannot publish a service without valid price, duration, category, and availability.

### 7.5 Availability

**PRO-AVA-001** — Set weekly recurring hours per location/staff, with breaks.

**PRO-AVA-002** — Add date-specific exceptions: closed days, holiday hours, extended hours, personal time off.

**PRO-AVA-003** — Set slot interval and minimum notice; maximum booking horizon.

**PRO-AVA-004** — Set travel buffer for at-home bookings.

**PRO-AVA-005** — Block time manually.

**PRO-AVA-006** — Changes must affect future availability without corrupting existing confirmed bookings.

**PRO-AVA-007** — The system must prevent overlapping confirmed/held bookings for the same staff member or resource.

### 7.6 Booking management

**PRO-BKG-001** — See a calendar and list of requests, upcoming, completed, cancelled, and no-shows.

**PRO-BKG-002** — Accept, decline (with reason), or propose a new time for approval requests within a configurable SLA.

**PRO-BKG-003** — View customer name, masked/contact-allowed phone, service, mode, address for at-home, notes, and payment status.

**PRO-BKG-004** — Mark complete, no-show, or cancel according to policy; each transition is recorded.

**PRO-BKG-005** — Reschedule without creating duplicate bookings or losing history.

**PRO-BKG-006** — Contact customer through platform-supported channels; avoid exposing unnecessary personal data.

**PRO-BKG-007** — See earnings per booking: gross, platform commission, payment fees (if passed through), refunds, net.

### 7.7 Payouts and finance

**PRO-FIN-001** — Add and verify a Nigerian settlement bank account.

**PRO-FIN-002** — View available, pending, and paid-out balances with a ledger explanation.

**PRO-FIN-003** — Request/automatic payout according to schedule.

**PRO-FIN-004** — Download statements and receipts.

**PRO-FIN-005** — See refunds, chargebacks, adjustments, and disputes affecting balance.

### 7.8 Reviews and reputation

**PRO-REP-001** — View ratings, review trends, and service-level feedback.

**PRO-REP-002** — Reply once to a review; flag abusive reviews for moderation.

**PRO-REP-003** — Cannot delete or edit customer reviews.

### 7.9 Notifications

Providers must receive new request, cancellation, reschedule, payment, payout, review, verification, and policy notifications.

---

## 8. Admin requirements

### 8.1 Users and access

**ADM-USR-001** — Search and view customers and providers with appropriate PII controls.

**ADM-USR-002** — Suspend/reactivate accounts with reason and audit trail.

**ADM-USR-003** — Assign/revoke admin roles with least privilege and MFA.

**ADM-USR-004** — Never allow self-service role escalation.

### 8.2 Provider verification and moderation

**ADM-VER-001** — Queue of submitted providers with SLA/aging.

**ADM-VER-002** — Review identity/business documents, services, portfolio, and coverage.

**ADM-VER-003** — Approve, reject, request changes, or suspend with structured reasons.

**ADM-VER-004** — Record reviewer, timestamp, decision, and notes.

**ADM-VER-005** — Moderate portfolio/profile media and reported content.

### 8.3 Catalog

**ADM-CAT-001** — Manage categories, subcategories, ordering, and SEO fields.

**ADM-CAT-002** — Review services for policy compliance and prohibited offerings.

**ADM-CAT-003** — Manage cities, areas, and service coverage definitions.

**ADM-CAT-004** — Manage platform-wide policies and fee rules.

### 8.4 Bookings

**ADM-BKG-001** — Search bookings by customer, provider, status, date, payment reference, and dispute.

**ADM-BKG-002** — View full timeline and status history.

**ADM-BKG-003** — Intervene (cancel/reschedule/complete) only through audited, permissioned actions.

**ADM-BKG-004** — Detect and resolve double-booking or stuck-hold incidents.

### 8.5 Payments, refunds, and payouts

**ADM-PAY-001** — View transactions, payment events, and reconciliation status.

**ADM-PAY-002** — Issue full/partial refunds with reason and audit trail.

**ADM-PAY-003** — Manage payout holds, failed transfers, and retries.

**ADM-PAY-004** — Configure commission rates by category/provider/date range.

**ADM-PAY-005** — Reconcile provider payouts against settlements.

**ADM-PAY-006** — Never expose full card data; the platform must not store card numbers.

### 8.6 Reviews and disputes

**ADM-MOD-001** — Moderate reviews and media with consistent policy.

**ADM-MOD-002** — Manage disputes through an evidence-based workflow.

**ADM-MOD-003** — Record resolution, refund, and communication.

### 8.7 Analytics and audit

**ADM-ANL-001** — Dashboard for GMV, net revenue, bookings, conversion, cancellation, no-show, active supply, repeat rate, and payout liability.

**ADM-ANL-002** — Cohort/area/category breakdowns.

**ADM-AUD-001** — Immutable admin activity log for all sensitive actions (role changes, verification, refunds, suspensions, commission changes, data exports).

**ADM-AUD-002** — Filter/search the log by actor, action, entity, and time.

---

## 9. Booking engine requirements

### 9.1 Booking status model

| Status | Meaning | Customer-visible label |
|---|---|---|
| `draft` | Selection in progress, not submitted | Not shown |
| `held` | Slot temporarily reserved pending payment | "Reserved — complete payment" |
| `requested` | Approval request submitted | "Awaiting provider" |
| `approved_pending_payment` | Provider accepted; payment due | "Accepted — pay to confirm" |
| `confirmed` | Payment verified or pay-later approved | "Confirmed" |
| `completed` | Service delivered | "Completed" |
| `cancelled_by_customer` | Customer cancelled | "Cancelled" |
| `cancelled_by_provider` | Provider cancelled | "Cancelled by provider" |
| `declined` | Provider declined request | "Declined" |
| `expired` | Hold/approval window elapsed | "Expired" |
| `no_show` | Customer did not attend | "No-show" |
| `disputed` | Under investigation | "In review" |

**Rule:** `requested`, `held`, and `approved_pending_payment` must never be presented as confirmed.

### 9.2 Instant booking flow

1. Customer selects service, mode, location, staff, date, and slot.
2. Server validates service publish state, provider approval, price, coverage, notice, and availability.
3. Server creates a short-lived hold inside a database transaction with a unique slot lock.
4. Server returns hold ID, expiry, and price breakdown.
5. Customer authenticates if not already authenticated and confirms details.
6. Server initializes a payment with an idempotency key.
7. Provider webhook confirms payment; server verifies signature and amount, then atomically converts hold to confirmed and records payment.
8. Customer sees confirmed booking; provider is notified.

If payment fails or expires: hold is released; no confirmed booking exists.

### 9.3 Provider-approval flow

1. Customer selects service, mode, location, staff, and preferred slot.
2. Server creates `requested` booking without holding the slot exclusively beyond a configurable short window (or optionally holds it; this is a product decision).
3. Provider accepts, declines with reason, or proposes another time.
4. On acceptance, server creates an `approved_pending_payment` state with expiry and notifies customer.
5. Customer pays; webhook verification confirms booking.
6. If decline/expiry: no charge; status recorded; customer may choose another slot.

### 9.4 Double-booking and concurrency rules

- A database-level exclusion constraint or serialized transaction must prevent overlapping active bookings for the same staff member/resource.
- Slot holds must have expiry and must be cleaned up by a scheduled job.
- Replayed requests must return the same result via idempotency keys.
- Payment webhooks must be idempotent by event ID and payment reference.
- A booking can have at most one successful payment for its required amount; duplicate charges must be detected and refunded.
- Confirmed bookings cannot be silently overwritten by reschedules; history must be preserved.

### 9.5 Reschedule and cancellation rules

- Policies are defined per service and snapshotted onto the booking at creation.
- Before payment: customer can abandon or change selection freely until hold expiry.
- After confirmation: cancellation window, fee, and refund are computed from the snapshotted policy.
- Provider cancellation must trigger a full refund of amounts paid (unless a dispute determines otherwise) and should affect provider reliability metrics.
- Reschedule requests must preserve the original booking until the replacement is confirmed.
- No-show handling requires provider attestation and an audit trail.

### 9.6 Time rules

- Store all timestamps in UTC.
- Render in Africa/Lagos for Nigerian users.
- Respect provider timezone for future expansion.
- Slot generation must account for duration + buffers + travel time.
- Minimum notice and maximum horizon are service/provider settings.

### 9.7 Price rules

- Prices are stored in minor currency units (kobo) to avoid floating-point errors.
- Currency is explicit (NGN at launch).
- Booking stores immutable price snapshots: service price, travel fee, deposit, commission, taxes (if applicable), total, balance.
- Price changes after booking do not alter existing bookings.
- Deposits can be fixed or percentage-based, with a minimum/maximum configured by the platform.

---

## 10. Payment requirements

### 10.1 Provider recommendation

Use **Paystack** as the primary Nigerian payment provider because it supports cards, bank transfer, USSD, payment initialization, verified webhooks, refunds, and marketplace/split settlement. Flutterwave may be added as a secondary provider later.

### 10.2 Payment requirements

**PAY-001** — Support full payment and deposit payment.

**PAY-002** — Initialize payments server-side only; never expose secret keys.

**PAY-003** — Verify every payment by:
1. Valid webhook signature;
2. Server-to-server verification of reference, amount, currency, and status;
3. Idempotent event processing;
4. Reconciliation against the expected booking/payment record.

**PAY-004** — A browser redirect or client-side callback is never sufficient proof of payment.

**PAY-005** — Store payment attempts, provider references, amounts, statuses, failure reasons, and raw payload references.

**PAY-006** — Support partial refunds, full refunds, and refund status tracking.

**PAY-007** — Calculate platform commission and provider net deterministically, with a ledger.

**PAY-008** — Support provider payouts (manual initially, automated when operationally ready) with reconciliation.

**PAY-009** — Handle failed, abandoned, duplicate, reversed, and disputed payments.

**PAY-010** — Never store raw card numbers, CVV, or full payment credentials.

**PAY-011** — Show clear naira amounts and fees; no hidden charges.

**PAY-012** — Payment required before confirmation for prepaid/deposit bookings; pay-later only when explicitly enabled by platform policy.

### 10.3 Refund matrix (initial proposal — requires business approval)

| Scenario | Refund |
|---|---|
| Provider declines request | No charge / full reversal of any authorization |
| Customer cancels before policy window | Full refund of amount paid |
| Customer cancels inside window | Policy-defined partial/full forfeiture |
| Provider cancels | Full refund; provider reliability impact |
| Duplicate charge | Full refund of duplicate |
| Service not delivered / upheld dispute | Full or partial refund per resolution |
| No-show | Policy-defined; typically deposit forfeited |

---

## 11. Notifications and communications

### 11.1 Channels

- In-app notifications (persistent)
- Email (transactional)
- SMS and/or WhatsApp (Nigeria-critical)
- Push notifications (later, only with explicit permission)

### 11.2 Requirements

- Templates are versioned and localized.
- Every notification has a delivery status and retry policy.
- Marketing consent is separate from transactional messages.
- Opt-outs are honoured for non-transactional channels.
- No sensitive personal data in notification previews.
- Provider contact details are revealed only when operationally necessary.

---

## 12. Trust, safety, and verification

- Provider identity verification (government ID) for independent professionals.
- Business verification (CAC registration where available, utility/address proof, owner ID).
- Payout account name must match verified identity/business.
- Portfolio authenticity checks and reporting.
- Prohibited services and content policy.
- Customer and provider blocking/reporting.
- Admin suspension with reason and appeal path.
- Fraud signals: duplicate accounts, unusual refunds, repeated no-shows, chargebacks, fake reviews.
- Safety guidance for at-home services, including provider/customer verification and emergency contact guidance.
- Incident response and law-enforcement request policy.

---

## 13. Data, privacy, and compliance

- Comply with the Nigeria Data Protection Act/NDPR: lawful basis, notice, consent, data minimization, retention, subject access, deletion, and breach response.
- Publish Privacy Policy, Terms of Service, Provider Agreement, Cancellation & Refund Policy, and Cookie Policy.
- Encrypt data in transit; rely on provider encryption at rest; restrict service-role access.
- Mask phone numbers and addresses in admin lists by default; reveal with permission and audit.
- Retain financial records per accounting/legal requirements even after account deletion.
- Do not sell customer data.
- Background-check or document-check providers according to risk.
- Ensure age policy for customers and providers.

---

## 14. Non-functional requirements

### 14.1 Performance

- Mobile p75 targets: LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1.
- Search results server-rendered or streamed; avoid blocking on client-side waterfalls.
- Optimize images with responsive formats and dimensions.
- Limit third-party scripts.
- Cache public discovery data appropriately with revalidation.
- Budget: initial JS for discovery pages should be reduced from the current animation-heavy baseline.

### 14.2 Reliability

- 99.9% monthly availability target for booking and payment flows.
- Graceful degradation when notifications or analytics fail.
- Payment webhook retries and dead-letter handling.
- Daily backups and documented restore procedure.
- No single point of failure in booking confirmation.

### 14.3 Security

- OWASP ASVS Level 2 baseline.
- Server-side authorization on every mutation.
- RLS as defence-in-depth, with tested policies.
- CSRF protection for cookie-authenticated mutations.
- Rate limiting on auth, booking, reviews, and payment initialization.
- Input validation with a shared schema (e.g., Zod).
- Security headers and CSP.
- Secrets only in server environment; no secrets in Git.
- Admin MFA.
- Audit logs for sensitive actions.
- Dependency and container scanning in CI.

### 14.4 Accessibility

- WCAG 2.2 AA target.
- Full keyboard support for discovery, filters, booking, and dashboards.
- Visible focus, semantic headings, labelled controls, error announcements.
- Reduced-motion alternatives for all animation.
- Contrast-checked brand palette.
- Screen-reader-tested booking and payment flows.

### 14.5 Localization and expansion

- NGN and Africa/Lagos first.
- Currency, timezone, phone, and address abstractions are data-driven.
- English at launch; architecture supports additional languages.
- City/area taxonomy is data-driven, not hardcoded to Lagos.
- Provider verification and payout rules are configurable per market.

### 14.6 Observability

- Structured logs with request IDs and redacted PII.
- Error tracking (e.g., Sentry).
- Metrics: search-to-profile, profile-to-slot, slot-to-hold, hold-to-payment, payment-to-confirmation, cancellation, refund, payout.
- Alerts for payment verification failures, webhook lag, booking conflicts, and error spikes.

---

## 15. Analytics and success metrics

### North-star

**Completed, paid bookings per month.**

### Funnel

1. Search/profile views
2. Service selection
3. Availability view
4. Hold/request created
5. Payment initialized
6. Payment verified
7. Booking confirmed
8. Booking completed
9. Review submitted

### Supply and trust

- Approved active providers
- Providers with ≥1 bookable service
- Portfolio completeness
- Verification SLA
- Response time to approval requests
- Cancellation and no-show rates
- Average rating (only from real reviews)
- Repeat customer rate
- GMV, net revenue, refund rate, payout liability

### Operational

- Double-booking incidents (target: zero)
- Payment reconciliation exceptions
- Support response time
- Dispute resolution time

---

## 16. Acceptance criteria for the marketplace MVP

The MVP is ready for a controlled Lagos pilot only when:

1. A customer can discover a real, approved provider by category, area, price, rating, and availability without logging in.
2. A customer can open a provider profile and see real services, prices in NGN, portfolio, policies, and genuine availability.
3. A customer can register/log in securely and complete an instant booking with a deposit or full payment.
4. An approval-required booking can be requested, accepted/declined/proposed by the provider, paid, and confirmed with correct status labels.
5. The server prevents double bookings and duplicate payments under concurrent requests.
6. Payment confirmation is webhook-verified and reconciled, never based on the browser.
7. A provider can complete onboarding, submit verification, publish services, set availability and coverage, and manage bookings and earnings.
8. An admin can verify providers, moderate content, view bookings/payments, issue refunds, manage disputes, configure commissions, and see an audit log.
9. Customers can cancel/reschedule according to policy and receive correct refunds.
10. Customers can review only completed bookings; providers can reply; moderation works.
11. Notifications are delivered for all critical booking and payment events.
12. RLS and server authorization tests prove that no user can access another user's data or escalate roles.
13. Accessibility, performance, security, and backup checks pass the launch gate.
14. Legal policies, support processes, and provider agreements are published.
15. No fabricated providers, reviews, or transactions are present in production.

---

## 17. Assumptions and decisions required before Phase 2

| Decision | Current assumption | Owner |
|---|---|---|
| Commission rate | To be approved (e.g., 10–15% of service value) | Business |
| Deposit policy | Percentage with min/max, configurable per service | Business/Finance |
| Cancellation windows | 24 h full refund; later partial/forfeit | Business |
| Payout cadence | Weekly or on-demand after pilot | Finance |
| Payment provider | Paystack | Business/Engineering |
| SMS/WhatsApp provider | Termii or equivalent | Operations |
| Email provider | Resend or equivalent | Engineering |
| Verification documents | Government ID + selfie; CAC for businesses | Operations |
| At-home launch | Phase 1 of marketplace or fast-follow | Business |
| Launch areas | Selected Lagos neighbourhoods | Operations |
| Support hours | Business hours with WhatsApp escalation | Operations |
| VAT/tax treatment | Confirm with accountant | Finance |
| Provider agreement | Required before approval | Legal |

---

## 18. Explicit non-goals for the next phase

Phase 2 must not attempt to deliver the entire marketplace. It should close critical security gaps, establish the real schema and server boundary, and prepare the discovery and provider foundations. Booking, payments, and full admin operations follow in later phases per `BARB_SPA_IMPLEMENTATION_ROADMAP.md`.
