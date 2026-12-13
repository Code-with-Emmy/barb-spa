-- Phase 3: Supply & Discovery RLS Hardening
-- Ensures draft/submitted/suspended providers, unpublished services, unapproved
-- portfolio items, and private verification records are never exposed publicly.

-- ---------------------------------------------------------------------------
-- 1. SECURITY DEFINER Helpers
-- ---------------------------------------------------------------------------

create or replace function public.is_provider_member(target_provider_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.provider_members pm
    join public.profiles p on p.id = pm.profile_id
    where pm.provider_id = target_provider_id
      and pm.profile_id = auth.uid()
      and pm.is_active = true
      and p.status = 'active'
  );
$$;

create or replace function public.is_provider_manager(target_provider_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.provider_members pm
    join public.profiles p on p.id = pm.profile_id
    where pm.provider_id = target_provider_id
      and pm.profile_id = auth.uid()
      and pm.is_active = true
      and pm.role in ('owner', 'manager')
      and p.status = 'active'
  )
  or exists (
    select 1
    from public.providers pr
    join public.profiles p on p.id = pr.owner_profile_id
    where pr.id = target_provider_id
      and pr.owner_profile_id = auth.uid()
      and p.status = 'active'
  );
$$;

create or replace function public.is_provider_published(target_provider_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.providers pr
    where pr.id = target_provider_id
      and pr.status = 'approved'
      and pr.published_at is not null
  );
$$;

revoke all on function public.is_provider_member(uuid) from public;
revoke all on function public.is_provider_manager(uuid) from public;
revoke all on function public.is_provider_published(uuid) from public;

grant execute on function public.is_provider_member(uuid) to anon, authenticated, service_role;
grant execute on function public.is_provider_manager(uuid) to authenticated, service_role;
grant execute on function public.is_provider_published(uuid) to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 2. Marketplace Areas & Service Categories (Public Active Read, Admin Write)
-- ---------------------------------------------------------------------------

alter table public.marketplace_areas enable row level security;
grant select on table public.marketplace_areas to anon, authenticated;
grant insert, update, delete on table public.marketplace_areas to authenticated;
grant all on table public.marketplace_areas to service_role;

drop policy if exists marketplace_areas_select_public on public.marketplace_areas;
create policy marketplace_areas_select_public
  on public.marketplace_areas for select
  to anon, authenticated
  using (is_active = true);

drop policy if exists marketplace_areas_manage_admin on public.marketplace_areas;
create policy marketplace_areas_manage_admin
  on public.marketplace_areas for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

alter table public.service_categories enable row level security;
grant select on table public.service_categories to anon, authenticated;
grant insert, update, delete on table public.service_categories to authenticated;
grant all on table public.service_categories to service_role;

drop policy if exists service_categories_select_public on public.service_categories;
create policy service_categories_select_public
  on public.service_categories for select
  to anon, authenticated
  using (is_active = true);

drop policy if exists service_categories_manage_admin on public.service_categories;
create policy service_categories_manage_admin
  on public.service_categories for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- 3. Providers & Provider Members
-- ---------------------------------------------------------------------------

alter table public.providers enable row level security;
grant select on table public.providers to anon, authenticated;
grant insert, update, delete on table public.providers to authenticated;
grant all on table public.providers to service_role;

drop policy if exists providers_select_public on public.providers;
create policy providers_select_public
  on public.providers for select
  to anon, authenticated
  using (status = 'approved' and published_at is not null);

drop policy if exists providers_select_member on public.providers;
create policy providers_select_member
  on public.providers for select
  to authenticated
  using (owner_profile_id = auth.uid() or public.is_provider_member(id));

drop policy if exists providers_select_admin on public.providers;
create policy providers_select_admin
  on public.providers for select
  to authenticated
  using (public.is_admin());

drop policy if exists providers_insert_own on public.providers;
create policy providers_insert_own
  on public.providers for insert
  to authenticated
  with check (
    owner_profile_id = auth.uid()
    and status in ('draft', 'submitted')
    and verification_status in ('unverified', 'pending')
  );

drop policy if exists providers_update_owner on public.providers;
create policy providers_update_owner
  on public.providers for update
  to authenticated
  using (public.is_provider_manager(id))
  with check (public.is_provider_manager(id));

drop policy if exists providers_manage_admin on public.providers;
create policy providers_manage_admin
  on public.providers for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

alter table public.provider_members enable row level security;
grant select, insert, update, delete on table public.provider_members to authenticated;
grant all on table public.provider_members to service_role;

drop policy if exists provider_members_select_self_or_mgr on public.provider_members;
create policy provider_members_select_self_or_mgr
  on public.provider_members for select
  to authenticated
  using (
    profile_id = auth.uid()
    or public.is_provider_member(provider_id)
    or public.is_admin()
  );

drop policy if exists provider_members_manage_owner on public.provider_members;
create policy provider_members_manage_owner
  on public.provider_members for all
  to authenticated
  using (public.is_provider_manager(provider_id) or public.is_admin())
  with check (public.is_provider_manager(provider_id) or public.is_admin());

-- ---------------------------------------------------------------------------
-- 4. Locations, Service Areas & Verifications
-- ---------------------------------------------------------------------------

alter table public.provider_locations enable row level security;
grant select on table public.provider_locations to anon, authenticated;
grant insert, update, delete on table public.provider_locations to authenticated;
grant all on table public.provider_locations to service_role;

drop policy if exists provider_locations_select_public on public.provider_locations;
create policy provider_locations_select_public
  on public.provider_locations for select
  to anon, authenticated
  using (is_active = true and public.is_provider_published(provider_id));

drop policy if exists provider_locations_select_member on public.provider_locations;
create policy provider_locations_select_member
  on public.provider_locations for select
  to authenticated
  using (public.is_provider_member(provider_id) or public.is_admin());

drop policy if exists provider_locations_manage_owner on public.provider_locations;
create policy provider_locations_manage_owner
  on public.provider_locations for all
  to authenticated
  using (public.is_provider_manager(provider_id) or public.is_admin())
  with check (public.is_provider_manager(provider_id) or public.is_admin());

alter table public.provider_service_areas enable row level security;
grant select on table public.provider_service_areas to anon, authenticated;
grant insert, update, delete on table public.provider_service_areas to authenticated;
grant all on table public.provider_service_areas to service_role;

drop policy if exists provider_service_areas_select_public on public.provider_service_areas;
create policy provider_service_areas_select_public
  on public.provider_service_areas for select
  to anon, authenticated
  using (is_active = true and public.is_provider_published(provider_id));

drop policy if exists provider_service_areas_select_member on public.provider_service_areas;
create policy provider_service_areas_select_member
  on public.provider_service_areas for select
  to authenticated
  using (public.is_provider_member(provider_id) or public.is_admin());

drop policy if exists provider_service_areas_manage_owner on public.provider_service_areas;
create policy provider_service_areas_manage_owner
  on public.provider_service_areas for all
  to authenticated
  using (public.is_provider_manager(provider_id) or public.is_admin())
  with check (public.is_provider_manager(provider_id) or public.is_admin());

alter table public.provider_verifications enable row level security;
grant select, insert, update, delete on table public.provider_verifications to authenticated;
grant all on table public.provider_verifications to service_role;

drop policy if exists provider_verifications_select_owner_or_admin on public.provider_verifications;
create policy provider_verifications_select_owner_or_admin
  on public.provider_verifications for select
  to authenticated
  using (public.is_provider_manager(provider_id) or public.is_admin());

drop policy if exists provider_verifications_insert_owner on public.provider_verifications;
create policy provider_verifications_insert_owner
  on public.provider_verifications for insert
  to authenticated
  with check (public.is_provider_manager(provider_id) and status = 'pending');

drop policy if exists provider_verifications_manage_admin on public.provider_verifications;
create policy provider_verifications_manage_admin
  on public.provider_verifications for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- 5. Services, Service Staff & Portfolio Media
-- ---------------------------------------------------------------------------

drop policy if exists services_select_public on public.services;
create policy services_select_public
  on public.services for select
  to anon, authenticated
  using (
    is_active = true
    and (
      provider_id is null
      or (is_published = true and public.is_provider_published(provider_id))
    )
  );

drop policy if exists services_select_provider on public.services;
create policy services_select_provider
  on public.services for select
  to authenticated
  using (provider_id is not null and public.is_provider_member(provider_id));

drop policy if exists services_manage_provider on public.services;
create policy services_manage_provider
  on public.services for all
  to authenticated
  using (provider_id is not null and public.is_provider_manager(provider_id))
  with check (provider_id is not null and public.is_provider_manager(provider_id));

alter table public.service_staff enable row level security;
grant select on table public.service_staff to anon, authenticated;
grant insert, update, delete on table public.service_staff to authenticated;
grant all on table public.service_staff to service_role;

drop policy if exists service_staff_select_public on public.service_staff;
create policy service_staff_select_public
  on public.service_staff for select
  to anon, authenticated
  using (true);

drop policy if exists service_staff_manage_admin on public.service_staff;
create policy service_staff_manage_admin
  on public.service_staff for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

alter table public.portfolio_media enable row level security;
grant select on table public.portfolio_media to anon, authenticated;
grant insert, update, delete on table public.portfolio_media to authenticated;
grant all on table public.portfolio_media to service_role;

drop policy if exists portfolio_media_select_public on public.portfolio_media;
create policy portfolio_media_select_public
  on public.portfolio_media for select
  to anon, authenticated
  using (moderation_status = 'approved' and public.is_provider_published(provider_id));

drop policy if exists portfolio_media_select_member on public.portfolio_media;
create policy portfolio_media_select_member
  on public.portfolio_media for select
  to authenticated
  using (public.is_provider_member(provider_id) or public.is_admin());

drop policy if exists portfolio_media_manage_provider on public.portfolio_media;
create policy portfolio_media_manage_provider
  on public.portfolio_media for all
  to authenticated
  using (public.is_provider_manager(provider_id) or public.is_admin())
  with check (public.is_provider_manager(provider_id) or public.is_admin());
