-- Phase 5: Server-Authoritative Booking Engine
-- Creates:
--   - bookings (with NGN kobo snapshots, policy snapshots, idempotency, Africa/Lagos timestamps)
--   - slot_holds (temporary reservation records with expiry)
--   - booking_status_history (immutable audit trail)
--   - booking_notifications (in-app + email stub tracking; never fake sent status)
--   - Concurrency-safe RPCs using pg_advisory_xact_lock

-- ---------------------------------------------------------------------------
-- 1. Bookings Table
-- ---------------------------------------------------------------------------

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  booking_reference text not null unique,
  customer_id uuid not null references public.profiles(id) on delete restrict,
  provider_id uuid not null references public.providers(id) on delete restrict,
  service_id uuid not null references public.services(id) on delete restrict,
  provider_member_id uuid references public.provider_members(id) on delete set null,
  location_id uuid references public.provider_locations(id) on delete set null,
  customer_address_id uuid references public.customer_addresses(id) on delete set null,
  service_area_id uuid references public.provider_service_areas(id) on delete set null,
  service_mode text not null check (service_mode in ('in_store', 'at_home')),
  booking_flow text not null check (booking_flow in ('instant', 'approval')),
  status text not null check (
    status in (
      'held',
      'requested',
      'approved_pending_payment',
      'proposed_new_time',
      'confirmed',
      'in_progress',
      'completed',
      'cancelled_by_customer',
      'cancelled_by_provider',
      'declined',
      'expired',
      'no_show'
    )
  ),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  timezone text not null default 'Africa/Lagos',
  proposed_starts_at timestamptz,
  proposed_ends_at timestamptz,
  service_price_kobo bigint not null check (service_price_kobo >= 0),
  travel_fee_kobo bigint not null default 0 check (travel_fee_kobo >= 0),
  deposit_due_kobo bigint not null default 0 check (deposit_due_kobo >= 0),
  total_kobo bigint not null check (total_kobo >= 0),
  cancellation_policy_snapshot text not null default 'flexible_24h',
  free_cancel_until timestamptz,
  idempotency_key text,
  hold_expires_at timestamptz,
  customer_notes text,
  cancellation_reason text,
  cancelled_by uuid references public.profiles(id) on delete set null,
  cancelled_at timestamptz,
  rescheduled_from_booking_id uuid references public.bookings(id) on delete set null,
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now()),
  check (ends_at > starts_at)
);

create unique index if not exists idx_bookings_customer_idempotency
  on public.bookings(customer_id, idempotency_key)
  where idempotency_key is not null;

create index if not exists idx_bookings_provider_window
  on public.bookings(provider_id, starts_at, ends_at, status);

create index if not exists idx_bookings_customer_created
  on public.bookings(customer_id, created_at desc);

create index if not exists idx_bookings_hold_expiry
  on public.bookings(hold_expires_at)
  where hold_expires_at is not null and status in ('held', 'requested', 'approved_pending_payment');

drop trigger if exists update_bookings_updated_at on public.bookings;
create trigger update_bookings_updated_at
  before update on public.bookings
  for each row execute function public.update_updated_at_column();

-- ---------------------------------------------------------------------------
-- 2. Slot Holds Table
-- ---------------------------------------------------------------------------

create table if not exists public.slot_holds (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings(id) on delete cascade,
  provider_id uuid not null references public.providers(id) on delete cascade,
  provider_member_id uuid references public.provider_members(id) on delete set null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  expires_at timestamptz not null,
  released_at timestamptz,
  created_at timestamptz not null default timezone('utc'::text, now()),
  check (ends_at > starts_at)
);

create index if not exists idx_slot_holds_active_window
  on public.slot_holds(provider_id, starts_at, ends_at)
  where released_at is null;

-- ---------------------------------------------------------------------------
-- 3. Booking Status History Table
-- ---------------------------------------------------------------------------

create table if not exists public.booking_status_history (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  from_status text,
  to_status text not null,
  actor_id uuid references public.profiles(id) on delete set null,
  actor_role text not null,
  reason text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc'::text, now())
);

create index if not exists idx_booking_history_booking
  on public.booking_status_history(booking_id, created_at asc);

-- ---------------------------------------------------------------------------
-- 4. Booking Notifications Table
-- ---------------------------------------------------------------------------

create table if not exists public.booking_notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_profile_id uuid not null references public.profiles(id) on delete cascade,
  booking_id uuid references public.bookings(id) on delete cascade,
  event_type text not null,
  channel text not null check (channel in ('in_app', 'email')),
  delivery_status text not null check (
    delivery_status in ('pending', 'delivered', 'skipped_no_provider', 'failed')
  ),
  title text not null,
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default timezone('utc'::text, now())
);

create index if not exists idx_booking_notifications_recipient
  on public.booking_notifications(recipient_profile_id, created_at desc);

-- ---------------------------------------------------------------------------
-- 5. RLS Policies (Strict Customer / Provider / Admin Scoping)
-- ---------------------------------------------------------------------------

alter table public.bookings enable row level security;
grant select on table public.bookings to authenticated;
grant all on table public.bookings to service_role;

drop policy if exists bookings_select_participant on public.bookings;
create policy bookings_select_participant
  on public.bookings for select
  to authenticated
  using (
    customer_id = auth.uid()
    or public.is_provider_member(provider_id)
    or public.is_admin()
  );

drop policy if exists bookings_manage_admin on public.bookings;
create policy bookings_manage_admin
  on public.bookings for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

alter table public.slot_holds enable row level security;
grant select on table public.slot_holds to anon, authenticated;
grant all on table public.slot_holds to service_role;

drop policy if exists slot_holds_select_active_public on public.slot_holds;
create policy slot_holds_select_active_public
  on public.slot_holds for select
  to anon, authenticated
  using (released_at is null and expires_at > timezone('utc'::text, now()));

alter table public.booking_status_history enable row level security;
grant select on table public.booking_status_history to authenticated;
grant all on table public.booking_status_history to service_role;

drop policy if exists booking_history_select_participant on public.booking_status_history;
create policy booking_history_select_participant
  on public.booking_status_history for select
  to authenticated
  using (
    exists (
      select 1 from public.bookings b
      where b.id = booking_id
        and (
          b.customer_id = auth.uid()
          or public.is_provider_member(b.provider_id)
          or public.is_admin()
        )
    )
  );

alter table public.booking_notifications enable row level security;
grant select, update on table public.booking_notifications to authenticated;
grant all on table public.booking_notifications to service_role;

drop policy if exists booking_notifications_select_own on public.booking_notifications;
create policy booking_notifications_select_own
  on public.booking_notifications for select
  to authenticated
  using (recipient_profile_id = auth.uid() or public.is_admin());

drop policy if exists booking_notifications_update_own on public.booking_notifications;
create policy booking_notifications_update_own
  on public.booking_notifications for update
  to authenticated
  using (recipient_profile_id = auth.uid())
  with check (recipient_profile_id = auth.uid());

-- ---------------------------------------------------------------------------
-- 6. Helper: Check Slot Availability Under Advisory Lock
-- ---------------------------------------------------------------------------

create or replace function public.assert_slot_available(
  p_provider_id uuid,
  p_starts_at timestamptz,
  p_ends_at timestamptz,
  p_exclude_booking_id uuid default null
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  lock_key text;
  has_conflict boolean;
begin
  lock_key := p_provider_id::text || ':' || to_char(p_starts_at at time zone 'Africa/Lagos', 'YYYY-MM-DD');
  perform pg_advisory_xact_lock(hashtext(lock_key));

  select exists (
    select 1
    from public.slot_holds h
    where h.provider_id = p_provider_id
      and h.released_at is null
      and h.expires_at > timezone('utc'::text, now())
      and (p_exclude_booking_id is null or h.booking_id <> p_exclude_booking_id)
      and h.starts_at < p_ends_at
      and h.ends_at > p_starts_at
  ) or exists (
    select 1
    from public.bookings b
    where b.provider_id = p_provider_id
      and (p_exclude_booking_id is null or b.id <> p_exclude_booking_id)
      and b.status in ('held', 'approved_pending_payment', 'confirmed', 'in_progress')
      and (b.hold_expires_at is null or b.hold_expires_at > timezone('utc'::text, now()) or b.status in ('confirmed', 'in_progress'))
      and b.starts_at < p_ends_at
      and b.ends_at > p_starts_at
  )
  into has_conflict;

  if has_conflict then
    raise exception 'SLOT_UNAVAILABLE: Selected time slot is no longer available';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- 7. Concurrency-Safe Booking Creation RPC
-- ---------------------------------------------------------------------------

create or replace function public.create_marketplace_booking(
  p_provider_id uuid,
  p_service_id uuid,
  p_service_mode text,
  p_starts_at timestamptz,
  p_ends_at timestamptz,
  p_location_id uuid default null,
  p_customer_address_id uuid default null,
  p_service_area_id uuid default null,
  p_provider_member_id uuid default null,
  p_idempotency_key text default null,
  p_customer_notes text default null,
  p_rescheduled_from_booking_id uuid default null
)
returns public.bookings
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_customer_id uuid := auth.uid();
  v_provider public.providers;
  v_service public.services;
  v_existing public.bookings;
  v_booking public.bookings;
  v_service_price_kobo bigint;
  v_travel_fee_kobo bigint := 0;
  v_total_kobo bigint;
  v_deposit_kobo bigint := 0;
  v_status text;
  v_hold_expires timestamptz;
  v_free_cancel_until timestamptz;
  v_ref text;
  v_notice_hours integer;
begin
  if v_customer_id is null then
    raise exception 'AUTH_REQUIRED: Authentication required to create a booking';
  end if;

  if p_ends_at <= p_starts_at then
    raise exception 'INVALID_WINDOW: End time must be after start time';
  end if;

  if p_idempotency_key is not null then
    select * into v_existing
    from public.bookings
    where customer_id = v_customer_id
      and idempotency_key = p_idempotency_key
    limit 1;

    if found then
      return v_existing;
    end if;
  end if;

  select * into v_provider
  from public.providers
  where id = p_provider_id
    and status = 'approved'
    and published_at is not null;

  if not found then
    raise exception 'PROVIDER_UNAVAILABLE: Provider is not approved for booking';
  end if;

  select * into v_service
  from public.services
  where id = p_service_id
    and provider_id = p_provider_id
    and is_active = true
    and is_published = true;

  if not found then
    raise exception 'SERVICE_UNAVAILABLE: Service is not available for booking';
  end if;

  if p_service_mode = 'in_store' then
    if not v_service.is_in_store or v_service.in_store_price_kobo is null then
      raise exception 'MODE_UNSUPPORTED: In-store mode is not enabled for this service';
    end if;
    v_service_price_kobo := v_service.in_store_price_kobo;
  elsif p_service_mode = 'at_home' then
    if not v_service.is_at_home or v_service.at_home_price_kobo is null then
      raise exception 'MODE_UNSUPPORTED: At-home mode is not enabled for this service';
    end if;
    v_service_price_kobo := v_service.at_home_price_kobo;
    v_travel_fee_kobo := coalesce(v_service.at_home_travel_fee_kobo, 0);
    if p_service_area_id is not null then
      select coalesce(travel_fee_kobo, v_travel_fee_kobo)
      into v_travel_fee_kobo
      from public.provider_service_areas
      where id = p_service_area_id
        and provider_id = p_provider_id
        and is_active = true;
    end if;
  else
    raise exception 'INVALID_MODE: Service mode must be in_store or at_home';
  end if;

  v_total_kobo := v_service_price_kobo + v_travel_fee_kobo;

  if v_service.deposit_type = 'fixed' and v_service.deposit_fixed_kobo is not null then
    v_deposit_kobo := least(v_service.deposit_fixed_kobo, v_total_kobo);
  elsif v_service.deposit_type = 'percentage' and v_service.deposit_percentage is not null then
    v_deposit_kobo := round((v_total_kobo * v_service.deposit_percentage) / 100.0);
  end if;

  -- Serialize and verify slot availability
  perform public.assert_slot_available(p_provider_id, p_starts_at, p_ends_at, null);

  if v_service.booking_mode = 'instant' and v_provider.instant_book_enabled then
    v_status := 'held';
    v_hold_expires := timezone('utc'::text, now()) + interval '15 minutes';
  else
    v_status := 'requested';
    v_hold_expires := timezone('utc'::text, now()) + interval '24 hours';
  end if;

  v_notice_hours := case v_provider.cancellation_policy
    when 'strict_72h' then 72
    when 'moderate_48h' then 48
    else 24
  end;
  v_free_cancel_until := p_starts_at - make_interval(hours => v_notice_hours);
  v_ref := 'BS-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));

  insert into public.bookings (
    booking_reference,
    customer_id,
    provider_id,
    service_id,
    provider_member_id,
    location_id,
    customer_address_id,
    service_area_id,
    service_mode,
    booking_flow,
    status,
    starts_at,
    ends_at,
    timezone,
    service_price_kobo,
    travel_fee_kobo,
    deposit_due_kobo,
    total_kobo,
    cancellation_policy_snapshot,
    free_cancel_until,
    idempotency_key,
    hold_expires_at,
    customer_notes,
    rescheduled_from_booking_id
  ) values (
    v_ref,
    v_customer_id,
    p_provider_id,
    p_service_id,
    p_provider_member_id,
    p_location_id,
    p_customer_address_id,
    p_service_area_id,
    p_service_mode,
    v_service.booking_mode,
    v_status,
    p_starts_at,
    p_ends_at,
    'Africa/Lagos',
    v_service_price_kobo,
    v_travel_fee_kobo,
    v_deposit_kobo,
    v_total_kobo,
    v_provider.cancellation_policy,
    v_free_cancel_until,
    p_idempotency_key,
    v_hold_expires,
    p_customer_notes,
    p_rescheduled_from_booking_id
  )
  returning * into v_booking;

  if v_status = 'held' then
    insert into public.slot_holds (
      booking_id, provider_id, provider_member_id, starts_at, ends_at, expires_at
    ) values (
      v_booking.id, p_provider_id, p_provider_member_id, p_starts_at, p_ends_at, v_hold_expires
    );
  end if;

  insert into public.booking_status_history (
    booking_id, from_status, to_status, actor_id, actor_role, reason
  ) values (
    v_booking.id,
    null,
    v_status,
    v_customer_id,
    'customer',
    case when v_status = 'held' then 'Instant slot reserved pending payment' else 'Booking request submitted for provider review' end
  );

  insert into public.booking_notifications (
    recipient_profile_id, booking_id, event_type, channel, delivery_status, title, body
  ) values (
    v_provider.owner_profile_id,
    v_booking.id,
    case when v_status = 'held' then 'booking_held' else 'booking_requested' end,
    'in_app',
    'delivered',
    case when v_status = 'held' then 'New slot hold' else 'New booking request' end,
    'Booking ' || v_booking.booking_reference || ' requires attention.'
  );

  return v_booking;
end;
$$;

-- ---------------------------------------------------------------------------
-- 8. Provider Response RPC (Accept / Decline / Propose Time / Complete / Cancel)
-- ---------------------------------------------------------------------------

create or replace function public.provider_respond_booking(
  p_booking_id uuid,
  p_action text,
  p_reason text default null,
  p_proposed_starts_at timestamptz default null,
  p_proposed_ends_at timestamptz default null
)
returns public.bookings
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_actor_id uuid := auth.uid();
  v_booking public.bookings;
  v_next_status text;
  v_hold_expires timestamptz;
begin
  select * into v_booking
  from public.bookings
  where id = p_booking_id;

  if not found then
    raise exception 'NOT_FOUND: Booking not found';
  end if;

  if not (public.is_provider_manager(v_booking.provider_id) or public.is_admin()) then
    raise exception 'FORBIDDEN: Only provider managers can perform this action';
  end if;

  if p_action = 'accept' then
    if v_booking.status <> 'requested' then
      raise exception 'INVALID_TRANSITION: Only requested bookings can be accepted';
    end if;
    perform public.assert_slot_available(
      v_booking.provider_id, v_booking.starts_at, v_booking.ends_at, v_booking.id
    );
    v_next_status := 'approved_pending_payment';
    v_hold_expires := timezone('utc'::text, now()) + interval '12 hours';

    update public.bookings
    set status = v_next_status, hold_expires_at = v_hold_expires
    where id = v_booking.id
    returning * into v_booking;

    insert into public.slot_holds (
      booking_id, provider_id, provider_member_id, starts_at, ends_at, expires_at
    ) values (
      v_booking.id, v_booking.provider_id, v_booking.provider_member_id,
      v_booking.starts_at, v_booking.ends_at, v_hold_expires
    )
    on conflict (booking_id) do update
      set expires_at = excluded.expires_at, released_at = null;

  elsif p_action = 'decline' then
    if v_booking.status <> 'requested' then
      raise exception 'INVALID_TRANSITION: Only requested bookings can be declined';
    end if;
    v_next_status := 'declined';
    update public.bookings
    set status = v_next_status, cancellation_reason = p_reason
    where id = v_booking.id
    returning * into v_booking;

  elsif p_action = 'propose_time' then
    if v_booking.status <> 'requested' then
      raise exception 'INVALID_TRANSITION: Only requested bookings can receive a new time proposal';
    end if;
    if p_proposed_starts_at is null or p_proposed_ends_at is null or p_proposed_ends_at <= p_proposed_starts_at then
      raise exception 'INVALID_WINDOW: Proposed start and end times are required';
    end if;
    perform public.assert_slot_available(
      v_booking.provider_id, p_proposed_starts_at, p_proposed_ends_at, v_booking.id
    );
    v_next_status := 'proposed_new_time';
    update public.bookings
    set status = v_next_status,
        proposed_starts_at = p_proposed_starts_at,
        proposed_ends_at = p_proposed_ends_at,
        hold_expires_at = timezone('utc'::text, now()) + interval '12 hours'
    where id = v_booking.id
    returning * into v_booking;

  elsif p_action = 'cancel' then
    if v_booking.status not in ('held', 'requested', 'approved_pending_payment', 'proposed_new_time', 'confirmed') then
      raise exception 'INVALID_TRANSITION: Booking cannot be cancelled in its current status';
    end if;
    v_next_status := 'cancelled_by_provider';
    update public.bookings
    set status = v_next_status,
        cancellation_reason = p_reason,
        cancelled_by = v_actor_id,
        cancelled_at = timezone('utc'::text, now())
    where id = v_booking.id
    returning * into v_booking;

    update public.slot_holds
    set released_at = timezone('utc'::text, now())
    where booking_id = v_booking.id and released_at is null;

  elsif p_action = 'complete' then
    if v_booking.status not in ('confirmed', 'in_progress') then
      raise exception 'INVALID_TRANSITION: Only confirmed bookings can be marked completed';
    end if;
    v_next_status := 'completed';
    update public.bookings
    set status = v_next_status
    where id = v_booking.id
    returning * into v_booking;

  elsif p_action = 'no_show' then
    if v_booking.status <> 'confirmed' then
      raise exception 'INVALID_TRANSITION: Only confirmed bookings can be marked no-show';
    end if;
    v_next_status := 'no_show';
    update public.bookings
    set status = v_next_status
    where id = v_booking.id
    returning * into v_booking;
  else
    raise exception 'INVALID_ACTION: Unsupported provider booking action';
  end if;

  insert into public.booking_status_history (
    booking_id, from_status, to_status, actor_id, actor_role, reason
  ) values (
    v_booking.id,
    null,
    v_next_status,
    v_actor_id,
    'provider',
    p_reason
  );

  insert into public.booking_notifications (
    recipient_profile_id, booking_id, event_type, channel, delivery_status, title, body
  ) values (
    v_booking.customer_id,
    v_booking.id,
    'booking_' || v_next_status,
    'in_app',
    'delivered',
    'Booking update: ' || replace(v_next_status, '_', ' '),
    'Your booking ' || v_booking.booking_reference || ' is now ' || replace(v_next_status, '_', ' ') || '.'
  );

  return v_booking;
end;
$$;

-- ---------------------------------------------------------------------------
-- 9. Customer Response RPC (Accept Proposed Time / Cancel)
-- ---------------------------------------------------------------------------

create or replace function public.customer_respond_booking(
  p_booking_id uuid,
  p_action text,
  p_reason text default null
)
returns public.bookings
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_actor_id uuid := auth.uid();
  v_booking public.bookings;
  v_next_status text;
  v_hold_expires timestamptz;
begin
  select * into v_booking
  from public.bookings
  where id = p_booking_id;

  if not found then
    raise exception 'NOT_FOUND: Booking not found';
  end if;

  if v_booking.customer_id <> v_actor_id and not public.is_admin() then
    raise exception 'FORBIDDEN: Only the booking customer can perform this action';
  end if;

  if p_action = 'accept_proposed_time' then
    if v_booking.status <> 'proposed_new_time' or v_booking.proposed_starts_at is null or v_booking.proposed_ends_at is null then
      raise exception 'INVALID_TRANSITION: No proposed time is pending acceptance';
    end if;

    perform public.assert_slot_available(
      v_booking.provider_id, v_booking.proposed_starts_at, v_booking.proposed_ends_at, v_booking.id
    );

    v_next_status := 'approved_pending_payment';
    v_hold_expires := timezone('utc'::text, now()) + interval '12 hours';

    update public.bookings
    set status = v_next_status,
        starts_at = v_booking.proposed_starts_at,
        ends_at = v_booking.proposed_ends_at,
        proposed_starts_at = null,
        proposed_ends_at = null,
        hold_expires_at = v_hold_expires
    where id = v_booking.id
    returning * into v_booking;

    insert into public.slot_holds (
      booking_id, provider_id, provider_member_id, starts_at, ends_at, expires_at
    ) values (
      v_booking.id, v_booking.provider_id, v_booking.provider_member_id,
      v_booking.starts_at, v_booking.ends_at, v_hold_expires
    )
    on conflict (booking_id) do update
      set starts_at = excluded.starts_at,
          ends_at = excluded.ends_at,
          expires_at = excluded.expires_at,
          released_at = null;

  elsif p_action = 'cancel' then
    if v_booking.status not in ('held', 'requested', 'approved_pending_payment', 'proposed_new_time', 'confirmed') then
      raise exception 'INVALID_TRANSITION: Booking cannot be cancelled in its current status';
    end if;
    v_next_status := 'cancelled_by_customer';
    update public.bookings
    set status = v_next_status,
        cancellation_reason = p_reason,
        cancelled_by = v_actor_id,
        cancelled_at = timezone('utc'::text, now())
    where id = v_booking.id
    returning * into v_booking;

    update public.slot_holds
    set released_at = timezone('utc'::text, now())
    where booking_id = v_booking.id and released_at is null;
  else
    raise exception 'INVALID_ACTION: Unsupported customer booking action';
  end if;

  insert into public.booking_status_history (
    booking_id, from_status, to_status, actor_id, actor_role, reason
  ) values (
    v_booking.id, null, v_next_status, v_actor_id, 'customer', p_reason
  );

  return v_booking;
end;
$$;

-- ---------------------------------------------------------------------------
-- 10. Hold Expiry Job RPC
-- ---------------------------------------------------------------------------

create or replace function public.expire_stale_booking_holds()
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_expired_count integer := 0;
  v_row record;
begin
  for v_row in
    update public.bookings
    set status = 'expired'
    where status in ('held', 'requested', 'approved_pending_payment', 'proposed_new_time')
      and hold_expires_at is not null
      and hold_expires_at <= timezone('utc'::text, now())
    returning id, status
  loop
    v_expired_count := v_expired_count + 1;

    update public.slot_holds
    set released_at = timezone('utc'::text, now())
    where booking_id = v_row.id and released_at is null;

    insert into public.booking_status_history (
      booking_id, from_status, to_status, actor_id, actor_role, reason
    ) values (
      v_row.id, null, 'expired', null, 'system', 'Reservation hold expired automatically'
    );
  end loop;

  return v_expired_count;
end;
$$;

revoke all on function public.assert_slot_available(uuid, timestamptz, timestamptz, uuid) from public;
revoke all on function public.create_marketplace_booking(uuid, uuid, text, timestamptz, timestamptz, uuid, uuid, uuid, uuid, text, text, uuid) from public;
revoke all on function public.provider_respond_booking(uuid, text, text, timestamptz, timestamptz) from public;
revoke all on function public.customer_respond_booking(uuid, text, text) from public;
revoke all on function public.expire_stale_booking_holds() from public;

grant execute on function public.create_marketplace_booking(uuid, uuid, text, timestamptz, timestamptz, uuid, uuid, uuid, uuid, text, text, uuid) to authenticated, service_role;
grant execute on function public.provider_respond_booking(uuid, text, text, timestamptz, timestamptz) to authenticated, service_role;
grant execute on function public.customer_respond_booking(uuid, text, text) to authenticated, service_role;
grant execute on function public.expire_stale_booking_holds() to service_role;
