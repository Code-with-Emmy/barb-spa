-- Phase 2 identity foundation.
-- Adds customer-owned profile data and the immutable administrative audit log
-- required to make privileged role changes traceable.

create table if not exists public.customer_addresses (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete cascade,
  label text not null default 'Home',
  address_line text not null,
  area text,
  city text not null default 'Lagos',
  state text not null default 'Lagos',
  country char(2) not null default 'NG',
  latitude numeric(9, 6),
  longitude numeric(9, 6),
  is_default boolean not null default false,
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now())
);

create index if not exists idx_customer_addresses_customer_id
  on public.customer_addresses(customer_id);
create unique index if not exists idx_customer_addresses_one_default
  on public.customer_addresses(customer_id)
  where is_default = true;

create table if not exists public.customer_profiles (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  marketing_opt_in boolean not null default false,
  notes text,
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now())
);

alter table public.customer_profiles
  add column if not exists default_address_id uuid
  references public.customer_addresses(id) on delete set null;

create table if not exists public.admin_activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_profile_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc'::text, now())
);

create index if not exists idx_admin_activity_logs_actor
  on public.admin_activity_logs(actor_profile_id);
create index if not exists idx_admin_activity_logs_created_at
  on public.admin_activity_logs(created_at desc);
create index if not exists idx_admin_activity_logs_entity
  on public.admin_activity_logs(entity_type, entity_id);

drop trigger if exists update_customer_profiles_updated_at on public.customer_profiles;
create trigger update_customer_profiles_updated_at
  before update on public.customer_profiles
  for each row execute function public.update_updated_at_column();

drop trigger if exists update_customer_addresses_updated_at on public.customer_addresses;
create trigger update_customer_addresses_updated_at
  before update on public.customer_addresses
  for each row execute function public.update_updated_at_column();

-- Existing customer accounts receive a customer profile without changing any
-- existing profile row. ON CONFLICT makes the migration safe to re-run.
insert into public.customer_profiles (profile_id)
select id from public.profiles where role = 'customer'
on conflict (profile_id) do nothing;
