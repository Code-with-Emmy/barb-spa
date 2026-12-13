-- Phase 8: Customer Account, Verified Reviews, Favourites & Notifications

-- ---------------------------------------------------------------------------
-- 1. Extend Customer Profiles with Notification Consent & Privacy Requests
-- ---------------------------------------------------------------------------

alter table public.customer_profiles
  add column if not exists marketing_opt_in boolean not null default false,
  add column if not exists sms_opt_in boolean not null default false,
  add column if not exists whatsapp_opt_in boolean not null default true,
  add column if not exists reminder_hours_before integer not null default 24
    check (reminder_hours_before between 1 and 72),
  add column if not exists data_export_requested_at timestamptz,
  add column if not exists deletion_requested_at timestamptz;

-- ---------------------------------------------------------------------------
-- 2. Extend Booking Notifications with Retry Metadata
-- ---------------------------------------------------------------------------

alter table public.booking_notifications
  add column if not exists retry_count integer not null default 0,
  add column if not exists last_error text,
  add column if not exists next_retry_at timestamptz;

-- ---------------------------------------------------------------------------
-- 3. Favourites Table
-- ---------------------------------------------------------------------------

create table if not exists public.favourites (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete cascade,
  provider_id uuid not null references public.providers(id) on delete cascade,
  created_at timestamptz not null default timezone('utc'::text, now()),
  unique (customer_id, provider_id)
);

create index if not exists idx_favourites_customer
  on public.favourites(customer_id, created_at desc);

alter table public.favourites enable row level security;
grant select, insert, delete on table public.favourites to authenticated;
grant all on table public.favourites to service_role;

drop policy if exists favourites_manage_own on public.favourites;
create policy favourites_manage_own
  on public.favourites for all
  to authenticated
  using (customer_id = auth.uid())
  with check (customer_id = auth.uid());

-- ---------------------------------------------------------------------------
-- 4. Verified Reviews Table & Aggregate Rating Trigger
-- ---------------------------------------------------------------------------

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings(id) on delete restrict,
  customer_id uuid not null references public.profiles(id) on delete restrict,
  provider_id uuid not null references public.providers(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text,
  provider_reply text,
  provider_replied_at timestamptz,
  moderation_status text not null default 'published' check (
    moderation_status in ('published', 'hidden', 'removed')
  ),
  moderated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now())
);

create index if not exists idx_reviews_provider_mod
  on public.reviews(provider_id, moderation_status, created_at desc);

drop trigger if exists update_reviews_updated_at on public.reviews;
create trigger update_reviews_updated_at
  before update on public.reviews
  for each row execute function public.update_updated_at_column();

alter table public.reviews enable row level security;
grant select on table public.reviews to anon, authenticated;
grant insert, update on table public.reviews to authenticated;
grant all on table public.reviews to service_role;

drop policy if exists reviews_select_published_public on public.reviews;
create policy reviews_select_published_public
  on public.reviews for select
  to anon, authenticated
  using (
    moderation_status = 'published'
    and public.is_provider_published(provider_id)
  );

drop policy if exists reviews_select_participant_or_admin on public.reviews;
create policy reviews_select_participant_or_admin
  on public.reviews for select
  to authenticated
  using (
    customer_id = auth.uid()
    or public.is_provider_member(provider_id)
    or public.is_admin()
  );

drop policy if exists reviews_manage_admin on public.reviews;
create policy reviews_manage_admin
  on public.reviews for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create or replace function public.recompute_provider_rating_aggregates()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_provider_id uuid := coalesce(new.provider_id, old.provider_id);
  v_avg numeric(3, 2);
  v_count integer;
begin
  select
    coalesce(round(avg(rating)::numeric, 2), 0.00),
    count(*)::integer
  into v_avg, v_count
  from public.reviews
  where provider_id = v_provider_id
    and moderation_status = 'published';

  perform set_config('app.recomputing_ratings', 'on', true);

  update public.providers
  set rating_avg = v_avg,
      rating_count = v_count
  where id = v_provider_id;

  perform set_config('app.recomputing_ratings', 'off', true);

  return null;
end;
$$;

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
    if not (pg_trigger_depth() > 0 and current_setting('app.recomputing_ratings', true) = 'on') then
      new.rating_avg := old.rating_avg;
      new.rating_count := old.rating_count;
    end if;
    new.completed_bookings_count := old.completed_bookings_count;
    new.owner_profile_id := old.owner_profile_id;
    return new;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_recompute_provider_rating on public.reviews;
create trigger trg_recompute_provider_rating
  after insert or update or delete on public.reviews
  for each row execute function public.recompute_provider_rating_aggregates();

-- ---------------------------------------------------------------------------
-- 5. Verified Review Submission & Provider Reply RPCs
-- ---------------------------------------------------------------------------

create or replace function public.submit_verified_review(
  p_booking_id uuid,
  p_rating integer,
  p_comment text default null
)
returns public.reviews
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_customer_id uuid := auth.uid();
  v_booking public.bookings;
  v_review public.reviews;
begin
  if v_customer_id is null then
    raise exception 'AUTH_REQUIRED: Authentication required to leave a review';
  end if;

  if p_rating < 1 or p_rating > 5 then
    raise exception 'INVALID_RATING: Rating must be between 1 and 5';
  end if;

  select * into v_booking
  from public.bookings
  where id = p_booking_id;

  if not found or v_booking.customer_id <> v_customer_id then
    raise exception 'FORBIDDEN: Booking not found for this customer';
  end if;

  if v_booking.status <> 'completed' then
    raise exception 'BOOKING_NOT_COMPLETED: Only completed bookings can be reviewed';
  end if;

  insert into public.reviews (
    booking_id, customer_id, provider_id, rating, comment, moderation_status
  ) values (
    v_booking.id, v_customer_id, v_booking.provider_id, p_rating, p_comment, 'published'
  )
  returning * into v_review;

  return v_review;
end;
$$;

create or replace function public.provider_reply_to_review(
  p_review_id uuid,
  p_reply text
)
returns public.reviews
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_review public.reviews;
begin
  select * into v_review
  from public.reviews
  where id = p_review_id;

  if not found then
    raise exception 'NOT_FOUND: Review not found';
  end if;

  if not (public.is_provider_manager(v_review.provider_id) or public.is_admin()) then
    raise exception 'FORBIDDEN: Only provider managers can reply to reviews';
  end if;

  update public.reviews
  set provider_reply = p_reply,
      provider_replied_at = timezone('utc'::text, now())
  where id = p_review_id
  returning * into v_review;

  return v_review;
end;
$$;

revoke all on function public.submit_verified_review(uuid, integer, text) from public;
revoke all on function public.provider_reply_to_review(uuid, text) from public;

grant execute on function public.submit_verified_review(uuid, integer, text) to authenticated, service_role;
grant execute on function public.provider_reply_to_review(uuid, text) to authenticated, service_role;
