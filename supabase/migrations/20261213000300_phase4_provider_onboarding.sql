-- Phase 4: Provider Onboarding, Availability, Policies & Dashboard Core
-- Additive migration extending providers and adding availability rules & exceptions.

-- ---------------------------------------------------------------------------
-- 1. Extend Providers with Onboarding, Policies & Payout Placeholder Fields
-- ---------------------------------------------------------------------------

alter table public.providers
  add column if not exists cancellation_policy text not null default 'flexible_24h'
    check (cancellation_policy in ('flexible_24h', 'moderate_48h', 'strict_72h')),
  add column if not exists advance_notice_hours integer not null default 2
    check (advance_notice_hours >= 0 and advance_notice_hours <= 168),
  add column if not exists booking_horizon_days integer not null default 30
    check (booking_horizon_days >= 1 and booking_horizon_days <= 180),
  add column if not exists payout_bank_name text,
  add column if not exists payout_account_last4 text,
  add column if not exists onboarding_step integer not null default 1
    check (onboarding_step >= 1 and onboarding_step <= 6),
  add column if not exists submitted_at timestamptz,
  add column if not exists notification_preferences jsonb not null default '{"email": true, "sms": false, "whatsapp": true}'::jsonb;

-- ---------------------------------------------------------------------------
-- 2. Provider Availability Rules (Recurring Weekly Schedule)
-- ---------------------------------------------------------------------------

create table if not exists public.provider_availability_rules (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  provider_member_id uuid references public.provider_members(id) on delete cascade,
  location_id uuid references public.provider_locations(id) on delete cascade,
  day_of_week integer not null check (day_of_week between 0 and 6),
  start_time time not null,
  end_time time not null,
  is_available boolean not null default true,
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now()),
  check (end_time > start_time)
);

create index if not exists idx_provider_avail_rules_provider_day
  on public.provider_availability_rules(provider_id, day_of_week, is_available);

create unique index if not exists idx_provider_avail_rules_unique_default
  on public.provider_availability_rules(provider_id, day_of_week)
  where provider_member_id is null and location_id is null;

drop trigger if exists update_provider_availability_rules_updated_at on public.provider_availability_rules;
create trigger update_provider_availability_rules_updated_at
  before update on public.provider_availability_rules
  for each row execute function public.update_updated_at_column();

-- ---------------------------------------------------------------------------
-- 3. Provider Availability Exceptions (Holidays, Time Off, Custom Hours)
-- ---------------------------------------------------------------------------

create table if not exists public.provider_availability_exceptions (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  provider_member_id uuid references public.provider_members(id) on delete cascade,
  exception_date date not null,
  is_closed boolean not null default true,
  start_time time,
  end_time time,
  reason text,
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now()),
  check (
    is_closed = true
    or (start_time is not null and end_time is not null and end_time > start_time)
  )
);

create index if not exists idx_provider_avail_exceptions_provider_date
  on public.provider_availability_exceptions(provider_id, exception_date);

drop trigger if exists update_provider_availability_exceptions_updated_at on public.provider_availability_exceptions;
create trigger update_provider_availability_exceptions_updated_at
  before update on public.provider_availability_exceptions
  for each row execute function public.update_updated_at_column();

-- ---------------------------------------------------------------------------
-- 4. RLS Policies for Availability Rules & Exceptions
-- ---------------------------------------------------------------------------

alter table public.provider_availability_rules enable row level security;
grant select on table public.provider_availability_rules to anon, authenticated;
grant insert, update, delete on table public.provider_availability_rules to authenticated;
grant all on table public.provider_availability_rules to service_role;

drop policy if exists provider_avail_rules_select_public on public.provider_availability_rules;
create policy provider_avail_rules_select_public
  on public.provider_availability_rules for select
  to anon, authenticated
  using (is_available = true and public.is_provider_published(provider_id));

drop policy if exists provider_avail_rules_select_member on public.provider_availability_rules;
create policy provider_avail_rules_select_member
  on public.provider_availability_rules for select
  to authenticated
  using (public.is_provider_member(provider_id) or public.is_admin());

drop policy if exists provider_avail_rules_manage_owner on public.provider_availability_rules;
create policy provider_avail_rules_manage_owner
  on public.provider_availability_rules for all
  to authenticated
  using (public.is_provider_manager(provider_id) or public.is_admin())
  with check (public.is_provider_manager(provider_id) or public.is_admin());

alter table public.provider_availability_exceptions enable row level security;
grant select on table public.provider_availability_exceptions to anon, authenticated;
grant insert, update, delete on table public.provider_availability_exceptions to authenticated;
grant all on table public.provider_availability_exceptions to service_role;

drop policy if exists provider_avail_exceptions_select_public on public.provider_availability_exceptions;
create policy provider_avail_exceptions_select_public
  on public.provider_availability_exceptions for select
  to anon, authenticated
  using (public.is_provider_published(provider_id));

drop policy if exists provider_avail_exceptions_select_member on public.provider_availability_exceptions;
create policy provider_avail_exceptions_select_member
  on public.provider_availability_exceptions for select
  to authenticated
  using (public.is_provider_member(provider_id) or public.is_admin());

drop policy if exists provider_avail_exceptions_manage_owner on public.provider_availability_exceptions;
create policy provider_avail_exceptions_manage_owner
  on public.provider_availability_exceptions for all
  to authenticated
  using (public.is_provider_manager(provider_id) or public.is_admin())
  with check (public.is_provider_manager(provider_id) or public.is_admin());

-- ---------------------------------------------------------------------------
-- 5. Guard Against Provider Self-Approval / Self-Verification
-- ---------------------------------------------------------------------------
-- Only service_role or platform admins may set status = 'approved' or
-- verification_status = 'verified' or published_at.

create or replace function public.guard_provider_privileged_fields()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  jwt_role text := coalesce(current_setting('request.jwt.claim.role', true), '');
begin
  if jwt_role = 'service_role' or (jwt_role = '' and auth.uid() is null) or public.is_admin() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.status not in ('draft', 'submitted') then
      raise exception 'Providers can only be created in draft or submitted status';
    end if;
    new.verification_status := 'unverified';
    new.published_at := null;
    new.rating_avg := 0.00;
    new.rating_count := 0;
    new.completed_bookings_count := 0;
    return new;
  end if;

  if tg_op = 'UPDATE' then
    if new.status is distinct from old.status then
      if not (
        old.status in ('draft', 'changes_requested')
        and new.status in ('draft', 'submitted')
      ) then
        raise exception 'Only administrators can approve, reject, or suspend providers';
      end if;
    end if;

    new.verification_status := old.verification_status;
    new.published_at := old.published_at;
    new.rating_avg := old.rating_avg;
    new.rating_count := old.rating_count;
    new.completed_bookings_count := old.completed_bookings_count;
    new.owner_profile_id := old.owner_profile_id;
    return new;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_guard_provider_privileged_fields on public.providers;
create trigger trg_guard_provider_privileged_fields
  before insert or update on public.providers
  for each row execute function public.guard_provider_privileged_fields();
