-- Phase 2 RLS hardening.
--
-- Fixes the critical privilege-escalation path on public.profiles, removes
-- recursive policy lookups, and introduces narrowly-scoped SECURITY DEFINER
-- helpers. All helper functions use an explicit search_path and restricted
-- execute grants.
--
-- This migration is non-destructive: it drops and recreates policies, but does
-- not delete or rewrite application rows.

-- ---------------------------------------------------------------------------
-- 1. Remove legacy policies (including the unsafe self-update policy)
-- ---------------------------------------------------------------------------

drop policy if exists "Users can view own profile" on public.profiles;
drop policy if exists "Users can update own profile" on public.profiles;
drop policy if exists "Admins can view all profiles" on public.profiles;

drop policy if exists "Anyone can view active barbers" on public.barbers;
drop policy if exists "Admins can manage barbers" on public.barbers;

drop policy if exists "Anyone can view active services" on public.services;
drop policy if exists "Admins can manage services" on public.services;

drop policy if exists "Users can view own appointments" on public.appointments;
drop policy if exists "Staff can view appointments assigned to them" on public.appointments;
drop policy if exists "Admins can view all appointments" on public.appointments;
drop policy if exists "Users can create appointments" on public.appointments;
drop policy if exists "Admins can update appointments" on public.appointments;

drop policy if exists "Anyone can view barber availability" on public.barber_availability;
drop policy if exists "Admins can manage availability" on public.barber_availability;

-- New policy names are dropped too so this migration is re-runnable.
drop policy if exists profiles_select_self on public.profiles;
drop policy if exists profiles_select_admin on public.profiles;
drop policy if exists profiles_select_staff_customer on public.profiles;
drop policy if exists profiles_update_self on public.profiles;

drop policy if exists barbers_select_public on public.barbers;
drop policy if exists barbers_select_own on public.barbers;
drop policy if exists barbers_select_admin on public.barbers;
drop policy if exists barbers_insert_admin on public.barbers;
drop policy if exists barbers_update_admin on public.barbers;
drop policy if exists barbers_update_own on public.barbers;
drop policy if exists barbers_delete_admin on public.barbers;

drop policy if exists services_select_public on public.services;
drop policy if exists services_select_admin on public.services;
drop policy if exists services_insert_admin on public.services;
drop policy if exists services_update_admin on public.services;
drop policy if exists services_delete_admin on public.services;

drop policy if exists appointments_select_customer on public.appointments;
drop policy if exists appointments_select_staff on public.appointments;
drop policy if exists appointments_select_admin on public.appointments;
drop policy if exists appointments_insert_customer on public.appointments;
drop policy if exists appointments_update_staff on public.appointments;
drop policy if exists appointments_update_admin on public.appointments;
drop policy if exists appointments_delete_admin on public.appointments;

drop policy if exists availability_select_public on public.barber_availability;
drop policy if exists availability_insert_owner on public.barber_availability;
drop policy if exists availability_update_owner on public.barber_availability;
drop policy if exists availability_delete_owner on public.barber_availability;
drop policy if exists availability_manage_admin on public.barber_availability;

drop policy if exists customer_profiles_select_self on public.customer_profiles;
drop policy if exists customer_profiles_select_admin on public.customer_profiles;
drop policy if exists customer_profiles_update_self on public.customer_profiles;

drop policy if exists customer_addresses_select_self on public.customer_addresses;
drop policy if exists customer_addresses_select_admin on public.customer_addresses;
drop policy if exists customer_addresses_insert_self on public.customer_addresses;
drop policy if exists customer_addresses_update_self on public.customer_addresses;
drop policy if exists customer_addresses_delete_self on public.customer_addresses;

drop policy if exists admin_activity_logs_select_admin on public.admin_activity_logs;

-- ---------------------------------------------------------------------------
-- 2. SECURITY DEFINER helpers (non-recursive, fixed search_path)
-- ---------------------------------------------------------------------------

create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select p.role
  from public.profiles p
  where p.id = auth.uid()
    and p.status = 'active';
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'admin'
      and p.status = 'active'
  );
$$;

create or replace function public.is_staff_or_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role in ('staff', 'admin')
      and p.status = 'active'
  );
$$;

create or replace function public.is_barber_owner(target_barber_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.barbers b
    where b.id = target_barber_id
      and b.profile_id = auth.uid()
  );
$$;

create or replace function public.is_staff_for_barber(target_barber_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select public.is_admin()
    or exists (
      select 1
      from public.barbers b
      where b.id = target_barber_id
        and b.profile_id = auth.uid()
    );
$$;

create or replace function public.staff_has_customer(target_customer_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.appointments a
    join public.barbers b on b.id = a.barber_id
    where a.customer_id = target_customer_id
      and b.profile_id = auth.uid()
  );
$$;

revoke all on function public.current_user_role() from public;
revoke all on function public.is_admin() from public;
revoke all on function public.is_staff_or_admin() from public;
revoke all on function public.is_barber_owner(uuid) from public;
revoke all on function public.is_staff_for_barber(uuid) from public;
revoke all on function public.staff_has_customer(uuid) from public;

grant execute on function public.current_user_role() to authenticated, service_role;
grant execute on function public.is_admin() to authenticated, service_role;
grant execute on function public.is_staff_or_admin() to authenticated, service_role;
grant execute on function public.is_barber_owner(uuid) to authenticated, service_role;
grant execute on function public.is_staff_for_barber(uuid) to authenticated, service_role;
grant execute on function public.staff_has_customer(uuid) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 3. Privileged profile fields are server/admin managed only
-- ---------------------------------------------------------------------------

revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;
grant update (full_name, phone, avatar_url) on table public.profiles to authenticated;
grant all on table public.profiles to service_role;

-- Defence in depth: even a future grant change cannot silently re-open
-- role/status self-escalation.
create or replace function public.protect_profile_privileged_fields()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.role is distinct from old.role
     or new.status is distinct from old.status
     or new.suspended_reason is distinct from old.suspended_reason then
    if auth.role() = 'service_role' or public.is_admin() then
      return new;
    end if;
    raise exception 'Only administrators may change privileged profile fields'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists protect_profile_privileged_fields on public.profiles;
create trigger protect_profile_privileged_fields
  before update on public.profiles
  for each row execute function public.protect_profile_privileged_fields();

revoke all on function public.protect_profile_privileged_fields() from public;

-- Trusted administrative role assignment. The only supported path for changing
-- a platform role, with actor checks and an immutable audit record.
create or replace function public.admin_set_user_role(
  target_profile_id uuid,
  new_role text
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  actor_id uuid := auth.uid();
  old_role text;
begin
  if actor_id is null or not public.is_admin() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  if actor_id = target_profile_id then
    raise exception 'Administrators cannot change their own role';
  end if;

  if new_role not in ('customer', 'staff', 'admin') then
    raise exception 'Invalid role: %', new_role using errcode = '22023';
  end if;

  select role into old_role
  from public.profiles
  where id = target_profile_id
  for update;

  if not found then
    raise exception 'Profile not found' using errcode = 'P0002';
  end if;

  if old_role = new_role then
    return;
  end if;

  update public.profiles
  set role = new_role
  where id = target_profile_id;

  insert into public.admin_activity_logs (
    actor_profile_id, action, entity_type, entity_id, metadata
  ) values (
    actor_id,
    'profile.role_changed',
    'profile',
    target_profile_id,
    jsonb_build_object('old_role', old_role, 'new_role', new_role)
  );
end;
$$;

revoke all on function public.admin_set_user_role(uuid, text) from public;
grant execute on function public.admin_set_user_role(uuid, text) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 4. Profile RLS
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;

create policy profiles_select_self
  on public.profiles for select
  to authenticated
  using (id = auth.uid());

create policy profiles_select_admin
  on public.profiles for select
  to authenticated
  using (public.is_admin());

-- Staff may see the customer attached to their own appointments, but not the
-- full customer directory.
create policy profiles_select_staff_customer
  on public.profiles for select
  to authenticated
  using (public.staff_has_customer(id));

-- Column grants restrict the writable columns to name/phone/avatar.
create policy profiles_update_self
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- ---------------------------------------------------------------------------
-- 5. Existing marketplace tables: least-privilege policies
-- ---------------------------------------------------------------------------

alter table public.barbers enable row level security;
grant select on table public.barbers to anon, authenticated;
grant insert, update, delete on table public.barbers to authenticated;
grant all on table public.barbers to service_role;

create policy barbers_select_public
  on public.barbers for select
  to anon, authenticated
  using (is_active = true);

create policy barbers_select_own
  on public.barbers for select
  to authenticated
  using (profile_id = auth.uid());

create policy barbers_select_admin
  on public.barbers for select
  to authenticated
  using (public.is_admin());

create policy barbers_insert_admin
  on public.barbers for insert
  to authenticated
  with check (public.is_admin());

create policy barbers_update_admin
  on public.barbers for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy barbers_update_own
  on public.barbers for update
  to authenticated
  using (profile_id = auth.uid())
  with check (profile_id = auth.uid());

create policy barbers_delete_admin
  on public.barbers for delete
  to authenticated
  using (public.is_admin());

alter table public.services enable row level security;
grant select on table public.services to anon, authenticated;
grant insert, update, delete on table public.services to authenticated;
grant all on table public.services to service_role;

create policy services_select_public
  on public.services for select
  to anon, authenticated
  using (is_active = true);

create policy services_select_admin
  on public.services for select
  to authenticated
  using (public.is_admin());

create policy services_insert_admin
  on public.services for insert
  to authenticated
  with check (public.is_admin());

create policy services_update_admin
  on public.services for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy services_delete_admin
  on public.services for delete
  to authenticated
  using (public.is_admin());

alter table public.appointments enable row level security;
grant select, insert, delete on table public.appointments to authenticated;
-- Status/notes only: cannot move a booking to another customer, barber,
-- service, or time through a direct table write.
grant update (status, notes) on table public.appointments to authenticated;
grant all on table public.appointments to service_role;

create policy appointments_select_customer
  on public.appointments for select
  to authenticated
  using (customer_id = auth.uid());

create policy appointments_select_staff
  on public.appointments for select
  to authenticated
  using (public.is_staff_for_barber(barber_id));

create policy appointments_select_admin
  on public.appointments for select
  to authenticated
  using (public.is_admin());

create policy appointments_insert_customer
  on public.appointments for insert
  to authenticated
  with check (
    customer_id = auth.uid()
    and status = 'pending'
  );

create policy appointments_update_staff
  on public.appointments for update
  to authenticated
  using (public.is_staff_for_barber(barber_id))
  with check (public.is_staff_for_barber(barber_id));

create policy appointments_update_admin
  on public.appointments for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy appointments_delete_admin
  on public.appointments for delete
  to authenticated
  using (public.is_admin());

alter table public.barber_availability enable row level security;
grant select on table public.barber_availability to anon, authenticated;
grant insert, update, delete on table public.barber_availability to authenticated;
grant all on table public.barber_availability to service_role;

create policy availability_select_public
  on public.barber_availability for select
  to anon, authenticated
  using (true);

create policy availability_insert_owner
  on public.barber_availability for insert
  to authenticated
  with check (public.is_barber_owner(barber_id));

create policy availability_update_owner
  on public.barber_availability for update
  to authenticated
  using (public.is_barber_owner(barber_id))
  with check (public.is_barber_owner(barber_id));

create policy availability_delete_owner
  on public.barber_availability for delete
  to authenticated
  using (public.is_barber_owner(barber_id));

create policy availability_manage_admin
  on public.barber_availability for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- 6. Customer identity tables
-- ---------------------------------------------------------------------------

alter table public.customer_profiles enable row level security;
grant select, update on table public.customer_profiles to authenticated;
grant all on table public.customer_profiles to service_role;

create policy customer_profiles_select_self
  on public.customer_profiles for select
  to authenticated
  using (profile_id = auth.uid());

create policy customer_profiles_select_admin
  on public.customer_profiles for select
  to authenticated
  using (public.is_admin());

create policy customer_profiles_update_self
  on public.customer_profiles for update
  to authenticated
  using (profile_id = auth.uid())
  with check (profile_id = auth.uid());

alter table public.customer_addresses enable row level security;
grant select, insert, update, delete on table public.customer_addresses to authenticated;
grant all on table public.customer_addresses to service_role;

create policy customer_addresses_select_self
  on public.customer_addresses for select
  to authenticated
  using (customer_id = auth.uid());

create policy customer_addresses_select_admin
  on public.customer_addresses for select
  to authenticated
  using (public.is_admin());

create policy customer_addresses_insert_self
  on public.customer_addresses for insert
  to authenticated
  with check (customer_id = auth.uid());

create policy customer_addresses_update_self
  on public.customer_addresses for update
  to authenticated
  using (customer_id = auth.uid())
  with check (customer_id = auth.uid());

create policy customer_addresses_delete_self
  on public.customer_addresses for delete
  to authenticated
  using (customer_id = auth.uid());

alter table public.admin_activity_logs enable row level security;
grant select on table public.admin_activity_logs to authenticated;
grant all on table public.admin_activity_logs to service_role;

create policy admin_activity_logs_select_admin
  on public.admin_activity_logs for select
  to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- 7. New-user provisioning (role is never taken from client metadata)
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles (id, email, full_name, role, status)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data->>'full_name',
    'customer',
    'active'
  )
  on conflict (id) do nothing;

  insert into public.customer_profiles (profile_id)
  values (new.id)
  on conflict (profile_id) do nothing;

  return new;
end;
$$;

revoke all on function public.handle_new_user() from public;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- 8. Schema/table baseline grants
-- ---------------------------------------------------------------------------

grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
