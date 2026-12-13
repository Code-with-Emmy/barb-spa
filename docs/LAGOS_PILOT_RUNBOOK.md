# Barb Spa — Lagos Pilot Operations & Incident Runbook

## 1. Scheduled Maintenance Jobs

Configure Vercel Cron (or an external scheduler) with `Authorization: Bearer $CRON_SECRET`:

| Job | Endpoint | Frequency | Purpose |
|---|---|---|---|
| Expire Stale Holds | `POST /api/jobs/expire-holds` | Every 5 minutes | Releases expired `held` / `approved_pending_payment` / `requested` slots |
| Reconcile Pending Payments | `POST /api/jobs/reconcile-payments` | Every 15 minutes | Verifies `initialized` / `pending` Paystack transactions and flags mismatches |

---

## 2. Backup & Restore Drill Procedure

1. Take a pre-migration snapshot in Supabase Dashboard (**Database → Backups**).
2. Restore the snapshot into the **staging** Supabase project (never production).
3. Run all SQL migrations (`supabase/migrations/*.sql`) in chronological order on staging.
4. Verify row counts on `profiles`, `providers`, `bookings`, `payments`, and `ledger_entries`.
5. Run `GET /api/health` on staging and verify `supabaseConfigured: true`, `paystackConfigured: true`.

---

## 3. Incident Response Runbooks

### A. Paystack Webhook Outage / Delayed Confirmation
1. Inspect `payment_events` and `payments` where `status = 'pending'`.
2. Trigger `POST /api/jobs/reconcile-payments` (admin auth or `CRON_SECRET`) to force server-to-server verification against Paystack `/transaction/verify/:reference`.
3. Do **not** manually mark bookings `confirmed` without a verified Paystack transaction record.

### B. Double-Booking or Availability Anomaly
1. Inspect `bookings` and `slot_holds` for the affected `provider_id` and `starts_at` window.
2. Verify `assert_slot_available()` advisory lock and `booking_status_history` timeline.
3. If a provider cannot honour an appointment, use `/admin/dashboard/operations` to cancel/refund the affected booking and log an immutable `admin_activity_logs` entry.

### C. Emergency Rollback via Feature Flags
Set in Vercel Environment Variables and redeploy/reload:
- Disable booking creation immediately: `NEXT_PUBLIC_FF_BOOKING=false`
- Disable checkout initialization: `NEXT_PUBLIC_FF_PAYMENTS=false`
- Restrict pilot to specific Lagos areas: `PILOT_ALLOWED_AREAS=lagos-lekki-phase-1,lagos-victoria-island`
