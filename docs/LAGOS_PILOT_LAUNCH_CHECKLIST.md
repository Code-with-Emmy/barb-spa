# Barb Spa — Lagos Pilot Launch Checklist (Phase 9)

## Security & Infrastructure
- [ ] Separate Supabase projects for `development`, `staging`, and `production`
- [ ] `SUPABASE_SERVICE_ROLE_KEY`, `PAYSTACK_SECRET_KEY`, and `CRON_SECRET` configured in Vercel only (never committed)
- [ ] All migrations `20261130000100` through `20261213000700` applied cleanly to staging and production
- [ ] `npm run secrets:check` and `npm run bundles:check` pass in CI
- [ ] Backup & restore drill completed on staging

## Real Pilot Supply (Zero Fabricated Data)
- [ ] Target cohort of real Lagos barbers, hair salons, spas, nail studios, and makeup artists onboarded via `/provider/onboarding`
- [ ] KYC/CAC verification documents approved in `/admin/dashboard/operations` before provider approval
- [ ] Real NGN pricing, studio locations, at-home coverage areas, and weekly schedules verified
- [ ] Zero synthetic seed data present in production database

## End-to-End Pilot Verification (Staging + Paystack Test Mode)
- [ ] Customer discovers provider on `/discover` and views `/discover/[slug]`
- [ ] Customer reserves slot on `/book/new` and completes Paystack test-mode payment
- [ ] Webhook / `/bookings/[id]/payment-status` confirms booking and writes 3 balanced `ledger_entries`
- [ ] Double-booking concurrency test passes (`tests/db/concurrency-stress.test.ts`)
- [ ] Customer cancellation within policy and admin refund (`/api/admin/refunds`) reconcile in ledger
- [ ] Completed booking customer submits verified review and provider rating aggregate updates

## Operations & Legal Readiness
- [ ] `/legal/terms`, `/legal/privacy`, `/legal/cancellation-policy`, and `/legal/provider-agreement` reviewed by legal counsel
- [ ] Cron jobs scheduled for `/api/jobs/expire-holds` and `/api/jobs/reconcile-payments`
- [ ] Support & dispute SLA staffing active for Lagos hours (WAT)
