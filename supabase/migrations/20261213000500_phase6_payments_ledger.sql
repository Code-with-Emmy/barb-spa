-- Phase 6: Payments, Deposits, Ledger & Payouts
-- Creates:
--   - platform_fee_rules
--   - payments (never stores card PAN/CVV)
--   - payment_events (webhook replay protection)
--   - ledger_entries (immutable double-entry accounting)
--   - refunds
--   - provider_bank_accounts
--   - payouts
--   - Server-authoritative confirmation, failure release, and refund RPCs

-- ---------------------------------------------------------------------------
-- 1. Platform Fee Rules
-- ---------------------------------------------------------------------------

create table if not exists public.platform_fee_rules (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  commission_bps integer not null check (commission_bps >= 0 and commission_bps <= 5000),
  fixed_fee_kobo bigint not null default 0 check (fixed_fee_kobo >= 0),
  is_active boolean not null default true,
  effective_from timestamptz not null default timezone('utc'::text, now()),
  created_at timestamptz not null default timezone('utc'::text, now())
);

insert into public.platform_fee_rules (name, commission_bps, fixed_fee_kobo, is_active)
select 'Lagos Launch Standard (10%)', 1000, 0, true
where not exists (
  select 1 from public.platform_fee_rules where is_active = true
);

-- ---------------------------------------------------------------------------
-- 2. Payments Table (No Card Data Stored)
-- ---------------------------------------------------------------------------

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete restrict,
  customer_id uuid not null references public.profiles(id) on delete restrict,
  provider_id uuid not null references public.providers(id) on delete restrict,
  reference text not null unique,
  idempotency_key text,
  payment_kind text not null check (payment_kind in ('deposit', 'full', 'balance')),
  currency char(3) not null default 'NGN' check (currency = 'NGN'),
  amount_kobo bigint not null check (amount_kobo > 0),
  platform_fee_kobo bigint not null default 0 check (platform_fee_kobo >= 0),
  provider_net_kobo bigint not null default 0 check (provider_net_kobo >= 0),
  commission_bps_snapshot integer not null default 1000,
  gateway text not null default 'paystack' check (gateway in ('paystack')),
  gateway_access_code text,
  authorization_url text,
  status text not null default 'initialized' check (
    status in (
      'initialized',
      'pending',
      'succeeded',
      'failed',
      'abandoned',
      'refunded',
      'partially_refunded'
    )
  ),
  paid_at timestamptz,
  verified_at timestamptz,
  failure_reason text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now())
);

create unique index if not exists idx_payments_booking_idempotency
  on public.payments(booking_id, idempotency_key)
  where idempotency_key is not null;

create index if not exists idx_payments_booking_status
  on public.payments(booking_id, status);

create index if not exists idx_payments_provider_status
  on public.payments(provider_id, status);

drop trigger if exists update_payments_updated_at on public.payments;
create trigger update_payments_updated_at
  before update on public.payments
  for each row execute function public.update_updated_at_column();

-- ---------------------------------------------------------------------------
-- 3. Payment Events (Webhook Replay Protection)
-- ---------------------------------------------------------------------------

create table if not exists public.payment_events (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid references public.payments(id) on delete set null,
  gateway text not null default 'paystack',
  event_id text not null,
  event_type text not null,
  reference text,
  signature_verified boolean not null default false,
  payload_hash text,
  raw_payload jsonb not null default '{}'::jsonb,
  processed_at timestamptz,
  created_at timestamptz not null default timezone('utc'::text, now()),
  unique (gateway, event_id)
);

create index if not exists idx_payment_events_reference
  on public.payment_events(reference);

-- ---------------------------------------------------------------------------
-- 4. Ledger Entries (Immutable Financial Ledger)
-- ---------------------------------------------------------------------------

create table if not exists public.ledger_entries (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete restrict,
  payment_id uuid references public.payments(id) on delete restrict,
  provider_id uuid not null references public.providers(id) on delete restrict,
  entry_type text not null check (
    entry_type in (
      'customer_charge',
      'platform_commission',
      'provider_payable',
      'refund_debit',
      'commission_reversal',
      'payout_debit'
    )
  ),
  direction text not null check (direction in ('credit', 'debit')),
  amount_kobo bigint not null check (amount_kobo >= 0),
  currency char(3) not null default 'NGN' check (currency = 'NGN'),
  description text,
  created_at timestamptz not null default timezone('utc'::text, now())
);

create index if not exists idx_ledger_entries_provider_created
  on public.ledger_entries(provider_id, created_at desc);

create index if not exists idx_ledger_entries_payment
  on public.ledger_entries(payment_id);

-- ---------------------------------------------------------------------------
-- 5. Refunds
-- ---------------------------------------------------------------------------

create table if not exists public.refunds (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments(id) on delete restrict,
  booking_id uuid not null references public.bookings(id) on delete restrict,
  initiated_by uuid references public.profiles(id) on delete set null,
  amount_kobo bigint not null check (amount_kobo > 0),
  reason text not null,
  status text not null default 'pending' check (status in ('pending', 'processed', 'failed')),
  gateway_refund_id text,
  processed_at timestamptz,
  created_at timestamptz not null default timezone('utc'::text, now())
);

-- ---------------------------------------------------------------------------
-- 6. Provider Bank Accounts & Payouts
-- ---------------------------------------------------------------------------

create table if not exists public.provider_bank_accounts (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  bank_name text not null,
  bank_code text not null,
  account_number_last4 char(4) not null,
  account_name text not null,
  paystack_recipient_code text,
  is_verified boolean not null default false,
  is_primary boolean not null default true,
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now())
);

drop trigger if exists update_provider_bank_accounts_updated_at on public.provider_bank_accounts;
create trigger update_provider_bank_accounts_updated_at
  before update on public.provider_bank_accounts
  for each row execute function public.update_updated_at_column();

create table if not exists public.payouts (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete restrict,
  bank_account_id uuid references public.provider_bank_accounts(id) on delete set null,
  amount_kobo bigint not null check (amount_kobo > 0),
  currency char(3) not null default 'NGN' check (currency = 'NGN'),
  status text not null default 'pending' check (status in ('pending', 'processing', 'paid', 'failed')),
  reference text not null unique,
  initiated_by uuid references public.profiles(id) on delete set null,
  paid_at timestamptz,
  notes text,
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now())
);

drop trigger if exists update_payouts_updated_at on public.payouts;
create trigger update_payouts_updated_at
  before update on public.payouts
  for each row execute function public.update_updated_at_column();

-- ---------------------------------------------------------------------------
-- 7. Hardened RLS Policies
-- ---------------------------------------------------------------------------

alter table public.platform_fee_rules enable row level security;
grant select on table public.platform_fee_rules to authenticated;
grant all on table public.platform_fee_rules to service_role;

drop policy if exists platform_fee_rules_select_auth on public.platform_fee_rules;
create policy platform_fee_rules_select_auth
  on public.platform_fee_rules for select
  to authenticated
  using (is_active = true or public.is_admin());

alter table public.payments enable row level security;
grant select on table public.payments to authenticated;
grant all on table public.payments to service_role;

drop policy if exists payments_select_participant on public.payments;
create policy payments_select_participant
  on public.payments for select
  to authenticated
  using (
    customer_id = auth.uid()
    or public.is_provider_manager(provider_id)
    or public.is_admin()
  );

alter table public.payment_events enable row level security;
grant select on table public.payment_events to authenticated;
grant all on table public.payment_events to service_role;

drop policy if exists payment_events_select_admin on public.payment_events;
create policy payment_events_select_admin
  on public.payment_events for select
  to authenticated
  using (public.is_admin());

alter table public.ledger_entries enable row level security;
grant select on table public.ledger_entries to authenticated;
grant all on table public.ledger_entries to service_role;

drop policy if exists ledger_entries_select_provider_or_admin on public.ledger_entries;
create policy ledger_entries_select_provider_or_admin
  on public.ledger_entries for select
  to authenticated
  using (public.is_provider_manager(provider_id) or public.is_admin());

alter table public.refunds enable row level security;
grant select on table public.refunds to authenticated;
grant all on table public.refunds to service_role;

drop policy if exists refunds_select_participant on public.refunds;
create policy refunds_select_participant
  on public.refunds for select
  to authenticated
  using (
    exists (
      select 1 from public.bookings b
      where b.id = booking_id
        and (
          b.customer_id = auth.uid()
          or public.is_provider_manager(b.provider_id)
          or public.is_admin()
        )
    )
  );

alter table public.provider_bank_accounts enable row level security;
grant select, insert, update on table public.provider_bank_accounts to authenticated;
grant all on table public.provider_bank_accounts to service_role;

drop policy if exists provider_bank_accounts_manage_owner on public.provider_bank_accounts;
create policy provider_bank_accounts_manage_owner
  on public.provider_bank_accounts for all
  to authenticated
  using (public.is_provider_manager(provider_id) or public.is_admin())
  with check (public.is_provider_manager(provider_id) or public.is_admin());

alter table public.payouts enable row level security;
grant select on table public.payouts to authenticated;
grant all on table public.payouts to service_role;

drop policy if exists payouts_select_provider_or_admin on public.payouts;
create policy payouts_select_provider_or_admin
  on public.payouts for select
  to authenticated
  using (public.is_provider_manager(provider_id) or public.is_admin());

-- ---------------------------------------------------------------------------
-- 8. Server-Authoritative Payment Confirmation & Ledger RPC
-- ---------------------------------------------------------------------------

create or replace function public.confirm_payment_and_booking(
  p_reference text,
  p_amount_kobo bigint,
  p_currency text,
  p_event_id text,
  p_event_type text,
  p_raw_payload jsonb default '{}'::jsonb
)
returns public.payments
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_payment public.payments;
  v_booking public.bookings;
  v_existing_event uuid;
begin
  select id into v_existing_event
  from public.payment_events
  where gateway = 'paystack' and event_id = p_event_id;

  select * into v_payment
  from public.payments
  where reference = p_reference
  for update;

  if not found then
    raise exception 'PAYMENT_NOT_FOUND: Unknown payment reference';
  end if;

  -- Idempotent replay protection
  if v_existing_event is not null or v_payment.status = 'succeeded' then
    return v_payment;
  end if;

  if upper(p_currency) <> 'NGN' then
    raise exception 'CURRENCY_MISMATCH: Expected NGN currency';
  end if;

  if p_amount_kobo <> v_payment.amount_kobo then
    raise exception 'AMOUNT_MISMATCH: Paid amount does not match expected kobo amount';
  end if;

  insert into public.payment_events (
    payment_id, gateway, event_id, event_type, reference,
    signature_verified, raw_payload, processed_at
  ) values (
    v_payment.id, 'paystack', p_event_id, p_event_type, p_reference,
    true, p_raw_payload, timezone('utc'::text, now())
  )
  on conflict (gateway, event_id) do nothing;

  update public.payments
  set status = 'succeeded',
      paid_at = timezone('utc'::text, now()),
      verified_at = timezone('utc'::text, now())
  where id = v_payment.id
  returning * into v_payment;

  -- Record double-entry accounting lines
  insert into public.ledger_entries (
    booking_id, payment_id, provider_id, entry_type, direction, amount_kobo, currency, description
  ) values
    (v_payment.booking_id, v_payment.id, v_payment.provider_id, 'customer_charge', 'credit', v_payment.amount_kobo, 'NGN', 'Verified customer payment ' || v_payment.reference),
    (v_payment.booking_id, v_payment.id, v_payment.provider_id, 'platform_commission', 'credit', v_payment.platform_fee_kobo, 'NGN', 'Platform commission (' || v_payment.commission_bps_snapshot || ' bps)'),
    (v_payment.booking_id, v_payment.id, v_payment.provider_id, 'provider_payable', 'credit', v_payment.provider_net_kobo, 'NGN', 'Net provider earnings for ' || v_payment.reference);

  select * into v_booking
  from public.bookings
  where id = v_payment.booking_id
  for update;

  if v_booking.status in ('held', 'approved_pending_payment', 'requested') then
    update public.bookings
    set status = 'confirmed',
        hold_expires_at = null
    where id = v_booking.id;

    update public.slot_holds
    set released_at = timezone('utc'::text, now())
    where booking_id = v_booking.id and released_at is null;

    insert into public.booking_status_history (
      booking_id, from_status, to_status, actor_id, actor_role, reason
    ) values (
      v_booking.id, v_booking.status, 'confirmed', v_payment.customer_id, 'system',
      'Confirmed after verified Paystack payment ' || v_payment.reference
    );

    insert into public.booking_notifications (
      recipient_profile_id, booking_id, event_type, channel, delivery_status, title, body
    ) values (
      v_booking.customer_id,
      v_booking.id,
      'booking_confirmed',
      'in_app',
      'delivered',
      'Booking Confirmed',
      'Payment verified for booking ' || v_booking.booking_reference || '.'
    );
  end if;

  return v_payment;
end;
$$;

-- ---------------------------------------------------------------------------
-- 9. Payment Failure / Abandonment Handler RPC
-- ---------------------------------------------------------------------------

create or replace function public.mark_payment_failed_and_release(
  p_reference text,
  p_status text default 'failed',
  p_reason text default null
)
returns public.payments
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_payment public.payments;
begin
  if p_status not in ('failed', 'abandoned') then
    raise exception 'INVALID_STATUS: Status must be failed or abandoned';
  end if;

  update public.payments
  set status = p_status,
      failure_reason = p_reason
  where reference = p_reference
    and status in ('initialized', 'pending')
  returning * into v_payment;

  if not found then
    select * into v_payment from public.payments where reference = p_reference;
    return v_payment;
  end if;

  update public.slot_holds
  set released_at = timezone('utc'::text, now())
  where booking_id = v_payment.booking_id
    and released_at is null
    and exists (
      select 1 from public.bookings b
      where b.id = v_payment.booking_id and b.status = 'held'
    );

  update public.bookings
  set status = 'expired'
  where id = v_payment.booking_id
    and status = 'held';

  return v_payment;
end;
$$;

-- ---------------------------------------------------------------------------
-- 10. Refund & Ledger Reversal RPC
-- ---------------------------------------------------------------------------

create or replace function public.record_payment_refund(
  p_payment_id uuid,
  p_amount_kobo bigint,
  p_reason text,
  p_actor_id uuid
)
returns public.refunds
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_payment public.payments;
  v_refund public.refunds;
  v_new_status text;
  v_commission_reversal bigint;
begin
  select * into v_payment
  from public.payments
  where id = p_payment_id
  for update;

  if not found then
    raise exception 'PAYMENT_NOT_FOUND: Payment does not exist';
  end if;

  if v_payment.status not in ('succeeded', 'partially_refunded') then
    raise exception 'INVALID_REFUND: Only succeeded payments can be refunded';
  end if;

  if p_amount_kobo <= 0 or p_amount_kobo > v_payment.amount_kobo then
    raise exception 'INVALID_AMOUNT: Refund amount exceeds original payment';
  end if;

  v_new_status := case
    when p_amount_kobo = v_payment.amount_kobo then 'refunded'
    else 'partially_refunded'
  end;

  v_commission_reversal := round((v_payment.platform_fee_kobo::numeric * p_amount_kobo::numeric) / v_payment.amount_kobo::numeric);

  insert into public.refunds (
    payment_id, booking_id, initiated_by, amount_kobo, reason, status, processed_at
  ) values (
    v_payment.id, v_payment.booking_id, p_actor_id, p_amount_kobo, p_reason, 'processed', timezone('utc'::text, now())
  )
  returning * into v_refund;

  update public.payments
  set status = v_new_status
  where id = v_payment.id;

  insert into public.ledger_entries (
    booking_id, payment_id, provider_id, entry_type, direction, amount_kobo, currency, description
  ) values
    (v_payment.booking_id, v_payment.id, v_payment.provider_id, 'refund_debit', 'debit', p_amount_kobo - v_commission_reversal, 'NGN', 'Refund reversal: ' || p_reason),
    (v_payment.booking_id, v_payment.id, v_payment.provider_id, 'commission_reversal', 'debit', v_commission_reversal, 'NGN', 'Commission reversal: ' || p_reason);

  return v_refund;
end;
$$;

revoke all on function public.confirm_payment_and_booking(text, bigint, text, text, text, jsonb) from public;
revoke all on function public.mark_payment_failed_and_release(text, text, text) from public;
revoke all on function public.record_payment_refund(uuid, bigint, text, uuid) from public;

grant execute on function public.confirm_payment_and_booking(text, bigint, text, text, text, jsonb) to service_role;
grant execute on function public.mark_payment_failed_and_release(text, text, text) to service_role;
grant execute on function public.record_payment_refund(uuid, bigint, text, uuid) to service_role;
