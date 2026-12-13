-- Phase 7: Admin Operations, Disputes, Verification Queue & Immutable Audit Log

-- ---------------------------------------------------------------------------
-- 1. Disputes Table
-- ---------------------------------------------------------------------------

create table if not exists public.disputes (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete restrict,
  opened_by uuid not null references public.profiles(id) on delete restrict,
  against_provider_id uuid not null references public.providers(id) on delete restrict,
  reason_category text not null check (
    reason_category in ('no_show', 'service_quality', 'payment_issue', 'safety', 'other')
  ),
  description text not null,
  evidence_urls text[] not null default '{}'::text[],
  status text not null default 'open' check (
    status in (
      'open',
      'under_review',
      'resolved_customer_refund',
      'resolved_provider_favour',
      'closed'
    )
  ),
  resolution_notes text,
  resolved_by uuid references public.profiles(id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now())
);

create index if not exists idx_disputes_status_created
  on public.disputes(status, created_at desc);

create index if not exists idx_disputes_booking
  on public.disputes(booking_id);

drop trigger if exists update_disputes_updated_at on public.disputes;
create trigger update_disputes_updated_at
  before update on public.disputes
  for each row execute function public.update_updated_at_column();

alter table public.disputes enable row level security;
grant select, insert on table public.disputes to authenticated;
grant all on table public.disputes to service_role;

drop policy if exists disputes_select_participant_or_admin on public.disputes;
create policy disputes_select_participant_or_admin
  on public.disputes for select
  to authenticated
  using (
    opened_by = auth.uid()
    or public.is_provider_manager(against_provider_id)
    or public.is_admin()
  );

drop policy if exists disputes_insert_participant on public.disputes;
create policy disputes_insert_participant
  on public.disputes for insert
  to authenticated
  with check (
    opened_by = auth.uid()
    and exists (
      select 1 from public.bookings b
      where b.id = booking_id
        and (b.customer_id = auth.uid() or public.is_provider_member(b.provider_id))
    )
  );

drop policy if exists disputes_manage_admin on public.disputes;
create policy disputes_manage_admin
  on public.disputes for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- 2. Enforce Append-Only Immutability on admin_activity_logs
-- ---------------------------------------------------------------------------

create or replace function public.prevent_audit_log_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception 'AUDIT_IMMUTABLE: admin_activity_logs is append-only and cannot be modified or deleted';
end;
$$;

drop trigger if exists trg_prevent_audit_log_mutation on public.admin_activity_logs;
create trigger trg_prevent_audit_log_mutation
  before update or delete on public.admin_activity_logs
  for each row execute function public.prevent_audit_log_mutation();

-- ---------------------------------------------------------------------------
-- 3. Admin Verification & Provider Approval RPCs
-- ---------------------------------------------------------------------------

create or replace function public.admin_review_verification(
  p_verification_id uuid,
  p_decision text,
  p_reason text default null
)
returns public.provider_verifications
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_actor uuid := auth.uid();
  v_verif public.provider_verifications;
  v_old_status text;
begin
  if not public.is_admin() then
    raise exception 'FORBIDDEN: Only administrators can review verifications';
  end if;

  if p_decision not in ('approved', 'rejected') then
    raise exception 'INVALID_DECISION: Decision must be approved or rejected';
  end if;

  select * into v_verif
  from public.provider_verifications
  where id = p_verification_id
  for update;

  if not found then
    raise exception 'NOT_FOUND: Verification record not found';
  end if;

  v_old_status := v_verif.status;

  update public.provider_verifications
  set status = p_decision,
      reviewed_by = v_actor,
      reviewed_at = timezone('utc'::text, now()),
      rejection_reason = case when p_decision = 'rejected' then p_reason else null end
  where id = v_verif.id
  returning * into v_verif;

  if p_decision = 'approved' then
    update public.providers
    set verification_status = 'verified'
    where id = v_verif.provider_id;
  elsif p_decision = 'rejected' then
    update public.providers
    set verification_status = 'rejected'
    where id = v_verif.provider_id;
  end if;

  insert into public.admin_activity_logs (
    actor_profile_id, action, entity_type, entity_id, metadata
  ) values (
    v_actor,
    'review_verification_' || p_decision,
    'provider_verifications',
    v_verif.id,
    jsonb_build_object(
      'provider_id', v_verif.provider_id,
      'from_status', v_old_status,
      'to_status', p_decision,
      'reason', p_reason
    )
  );

  return v_verif;
end;
$$;

create or replace function public.admin_review_provider(
  p_provider_id uuid,
  p_decision text,
  p_reason text default null
)
returns public.providers
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_actor uuid := auth.uid();
  v_provider public.providers;
  v_old_status text;
  v_has_approved_verif boolean;
begin
  if not public.is_admin() then
    raise exception 'FORBIDDEN: Only administrators can approve or suspend providers';
  end if;

  if p_decision not in ('approved', 'changes_requested', 'rejected', 'suspended') then
    raise exception 'INVALID_DECISION: Unsupported provider decision';
  end if;

  select * into v_provider
  from public.providers
  where id = p_provider_id
  for update;

  if not found then
    raise exception 'NOT_FOUND: Provider not found';
  end if;

  if p_decision = 'approved' then
    select exists (
      select 1 from public.provider_verifications
      where provider_id = p_provider_id and status = 'approved'
    ) into v_has_approved_verif;

    if not v_has_approved_verif then
      raise exception 'VERIFICATION_REQUIRED: Provider must have an approved verification record before approval';
    end if;
  end if;

  v_old_status := v_provider.status;

  update public.providers
  set status = p_decision,
      published_at = case
        when p_decision = 'approved' then coalesce(published_at, timezone('utc'::text, now()))
        when p_decision in ('suspended', 'rejected') then null
        else published_at
      end
  where id = v_provider.id
  returning * into v_provider;

  insert into public.admin_activity_logs (
    actor_profile_id, action, entity_type, entity_id, metadata
  ) values (
    v_actor,
    'review_provider_' || p_decision,
    'providers',
    v_provider.id,
    jsonb_build_object(
      'from_status', v_old_status,
      'to_status', p_decision,
      'reason', p_reason
    )
  );

  return v_provider;
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. Admin Account Status, Portfolio Moderation, Commission & Dispute RPCs
-- ---------------------------------------------------------------------------

create or replace function public.admin_set_account_status(
  p_profile_id uuid,
  p_status text,
  p_reason text
)
returns public.profiles
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_actor uuid := auth.uid();
  v_profile public.profiles;
  v_old_status text;
begin
  if not public.is_admin() then
    raise exception 'FORBIDDEN: Only administrators can change account status';
  end if;

  if p_profile_id = v_actor then
    raise exception 'SELF_MODIFICATION_FORBIDDEN: Administrators cannot suspend themselves';
  end if;

  if p_status not in ('active', 'suspended') then
    raise exception 'INVALID_STATUS: Status must be active or suspended';
  end if;

  select * into v_profile
  from public.profiles
  where id = p_profile_id
  for update;

  if not found then
    raise exception 'NOT_FOUND: Profile not found';
  end if;

  v_old_status := v_profile.status;

  update public.profiles
  set status = p_status,
      suspended_reason = case when p_status = 'suspended' then p_reason else null end
  where id = p_profile_id
  returning * into v_profile;

  insert into public.admin_activity_logs (
    actor_profile_id, action, entity_type, entity_id, metadata
  ) values (
    v_actor,
    'account_status_' || p_status,
    'profiles',
    p_profile_id,
    jsonb_build_object(
      'from_status', v_old_status,
      'to_status', p_status,
      'reason', p_reason
    )
  );

  return v_profile;
end;
$$;

create or replace function public.admin_moderate_portfolio(
  p_media_id uuid,
  p_status text,
  p_reason text default null
)
returns public.portfolio_media
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_actor uuid := auth.uid();
  v_media public.portfolio_media;
begin
  if not public.is_admin() then
    raise exception 'FORBIDDEN: Only administrators can moderate portfolio media';
  end if;

  if p_status not in ('approved', 'rejected') then
    raise exception 'INVALID_STATUS: Moderation status must be approved or rejected';
  end if;

  update public.portfolio_media
  set moderation_status = p_status
  where id = p_media_id
  returning * into v_media;

  if not found then
    raise exception 'NOT_FOUND: Portfolio media item not found';
  end if;

  insert into public.admin_activity_logs (
    actor_profile_id, action, entity_type, entity_id, metadata
  ) values (
    v_actor,
    'moderate_portfolio_' || p_status,
    'portfolio_media',
    v_media.id,
    jsonb_build_object('provider_id', v_media.provider_id, 'reason', p_reason)
  );

  return v_media;
end;
$$;

create or replace function public.admin_update_commission_rule(
  p_commission_bps integer,
  p_fixed_fee_kobo bigint,
  p_name text,
  p_reason text
)
returns public.platform_fee_rules
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_actor uuid := auth.uid();
  v_rule public.platform_fee_rules;
begin
  if not public.is_admin() then
    raise exception 'FORBIDDEN: Only administrators can update commission rules';
  end if;

  update public.platform_fee_rules
  set is_active = false
  where is_active = true;

  insert into public.platform_fee_rules (
    name, commission_bps, fixed_fee_kobo, is_active
  ) values (
    p_name, p_commission_bps, p_fixed_fee_kobo, true
  )
  returning * into v_rule;

  insert into public.admin_activity_logs (
    actor_profile_id, action, entity_type, entity_id, metadata
  ) values (
    v_actor,
    'update_commission_rule',
    'platform_fee_rules',
    v_rule.id,
    jsonb_build_object(
      'commission_bps', p_commission_bps,
      'fixed_fee_kobo', p_fixed_fee_kobo,
      'reason', p_reason
    )
  );

  return v_rule;
end;
$$;

create or replace function public.admin_resolve_dispute(
  p_dispute_id uuid,
  p_status text,
  p_resolution_notes text
)
returns public.disputes
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_actor uuid := auth.uid();
  v_dispute public.disputes;
  v_old_status text;
begin
  if not public.is_admin() then
    raise exception 'FORBIDDEN: Only administrators can resolve disputes';
  end if;

  if p_status not in ('under_review', 'resolved_customer_refund', 'resolved_provider_favour', 'closed') then
    raise exception 'INVALID_STATUS: Unsupported dispute resolution status';
  end if;

  select * into v_dispute
  from public.disputes
  where id = p_dispute_id
  for update;

  if not found then
    raise exception 'NOT_FOUND: Dispute not found';
  end if;

  v_old_status := v_dispute.status;

  update public.disputes
  set status = p_status,
      resolution_notes = p_resolution_notes,
      resolved_by = v_actor,
      resolved_at = timezone('utc'::text, now())
  where id = p_dispute_id
  returning * into v_dispute;

  insert into public.admin_activity_logs (
    actor_profile_id, action, entity_type, entity_id, metadata
  ) values (
    v_actor,
    'resolve_dispute',
    'disputes',
    v_dispute.id,
    jsonb_build_object(
      'from_status', v_old_status,
      'to_status', p_status,
      'resolution_notes', p_resolution_notes
    )
  );

  return v_dispute;
end;
$$;

revoke all on function public.admin_review_verification(uuid, text, text) from public;
revoke all on function public.admin_review_provider(uuid, text, text) from public;
revoke all on function public.admin_set_account_status(uuid, text, text) from public;
revoke all on function public.admin_moderate_portfolio(uuid, text, text) from public;
revoke all on function public.admin_update_commission_rule(integer, bigint, text, text) from public;
revoke all on function public.admin_resolve_dispute(uuid, text, text) from public;

grant execute on function public.admin_review_verification(uuid, text, text) to authenticated, service_role;
grant execute on function public.admin_review_provider(uuid, text, text) to authenticated, service_role;
grant execute on function public.admin_set_account_status(uuid, text, text) to authenticated, service_role;
grant execute on function public.admin_moderate_portfolio(uuid, text, text) to authenticated, service_role;
grant execute on function public.admin_update_commission_rule(integer, bigint, text, text) to authenticated, service_role;
grant execute on function public.admin_resolve_dispute(uuid, text, text) to authenticated, service_role;
