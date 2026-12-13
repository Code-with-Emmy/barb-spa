-- Phase 3: Real Supply and Discovery Schema
-- Additive, non-destructive migration introducing:
--   - marketplace_areas (Lagos launch areas + multi-city config)
--   - service_categories (launch beauty & personal-care taxonomy)
--   - providers, provider_members, provider_locations, provider_service_areas, provider_verifications
--   - services marketplace extensions (provider ownership, NGN kobo pricing, in-store/at-home, booking mode)
--   - service_staff, portfolio_media

-- ---------------------------------------------------------------------------
-- 1. Marketplace Areas (Configuration)
-- ---------------------------------------------------------------------------

create table if not exists public.marketplace_areas (
  id uuid primary key default gen_random_uuid(),
  city text not null,
  area text not null,
  slug text not null unique,
  state text not null,
  country char(2) not null default 'NG',
  latitude numeric(9, 6),
  longitude numeric(9, 6),
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now())
);

create index if not exists idx_marketplace_areas_city_active
  on public.marketplace_areas(city, is_active, sort_order);

-- ---------------------------------------------------------------------------
-- 2. Service Categories (Configuration)
-- ---------------------------------------------------------------------------

create table if not exists public.service_categories (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.service_categories(id) on delete set null,
  name text not null,
  slug text not null unique,
  description text,
  icon text,
  image_url text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  seo_title text,
  seo_description text,
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now())
);

create index if not exists idx_service_categories_active_order
  on public.service_categories(is_active, sort_order);

-- ---------------------------------------------------------------------------
-- 3. Providers & Multi-Staff Membership
-- ---------------------------------------------------------------------------

create table if not exists public.providers (
  id uuid primary key default gen_random_uuid(),
  owner_profile_id uuid not null references public.profiles(id) on delete restrict,
  provider_type text not null
    check (provider_type in ('independent', 'business')),
  display_name text not null,
  legal_name text,
  slug text not null unique,
  bio text,
  status text not null default 'draft'
    check (status in (
      'draft', 'submitted', 'under_review', 'changes_requested',
      'approved', 'rejected', 'suspended'
    )),
  verification_status text not null default 'unverified'
    check (verification_status in (
      'unverified', 'pending', 'verified', 'rejected', 'expired'
    )),
  rating_avg numeric(3, 2) not null default 0.00,
  rating_count integer not null default 0,
  completed_bookings_count integer not null default 0,
  response_time_minutes integer,
  instant_book_enabled boolean not null default true,
  at_home_enabled boolean not null default false,
  profile_image_url text,
  cover_image_url text,
  languages text[] not null default array['English']::text[],
  amenities text[] not null default '{}'::text[],
  published_at timestamptz,
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now())
);

create index if not exists idx_providers_owner on public.providers(owner_profile_id);
create index if not exists idx_providers_status_published
  on public.providers(status, published_at);
create index if not exists idx_providers_type on public.providers(provider_type);
create index if not exists idx_providers_rating on public.providers(rating_avg desc);

create table if not exists public.provider_members (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'staff'
    check (role in ('owner', 'manager', 'staff')),
  display_title text,
  is_active boolean not null default true,
  invited_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now()),
  unique (provider_id, profile_id)
);

create index if not exists idx_provider_members_profile
  on public.provider_members(profile_id, is_active);

-- ---------------------------------------------------------------------------
-- 4. Provider Locations, Service Areas & Verifications
-- ---------------------------------------------------------------------------

create table if not exists public.provider_locations (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  name text not null,
  address_line text not null,
  area text not null,
  city text not null default 'Lagos',
  state text not null default 'Lagos',
  country char(2) not null default 'NG',
  latitude numeric(9, 6),
  longitude numeric(9, 6),
  phone text,
  timezone text not null default 'Africa/Lagos',
  is_primary boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now())
);

create index if not exists idx_provider_locations_provider_active
  on public.provider_locations(provider_id, is_active);
create index if not exists idx_provider_locations_city_area
  on public.provider_locations(city, area);

create table if not exists public.provider_service_areas (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  city text not null default 'Lagos',
  area text not null,
  center_latitude numeric(9, 6),
  center_longitude numeric(9, 6),
  radius_km numeric(5, 2),
  travel_fee_kobo bigint not null default 0 check (travel_fee_kobo >= 0),
  minimum_booking_kobo bigint not null default 0 check (minimum_booking_kobo >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now())
);

create index if not exists idx_provider_service_areas_provider
  on public.provider_service_areas(provider_id, is_active);
create index if not exists idx_provider_service_areas_city_area
  on public.provider_service_areas(city, area);

create table if not exists public.provider_verifications (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  verification_type text not null
    check (verification_type in ('identity', 'business', 'address', 'payout')),
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected', 'expired')),
  document_type text,
  document_storage_path text,
  document_hash text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  rejection_reason text,
  expires_at timestamptz,
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now())
);

create index if not exists idx_provider_verifications_provider_status
  on public.provider_verifications(provider_id, status);

-- ---------------------------------------------------------------------------
-- 5. Marketplace Services, Staff Assignment & Portfolio Media
-- ---------------------------------------------------------------------------

alter table public.services
  add column if not exists provider_id uuid references public.providers(id) on delete cascade,
  add column if not exists category_id uuid references public.service_categories(id) on delete set null,
  add column if not exists slug text,
  add column if not exists duration_minutes integer,
  add column if not exists buffer_before_minutes integer not null default 0,
  add column if not exists buffer_after_minutes integer not null default 0,
  add column if not exists in_store_price_kobo bigint,
  add column if not exists at_home_price_kobo bigint,
  add column if not exists at_home_travel_fee_kobo bigint not null default 0,
  add column if not exists deposit_type text not null default 'none'
    check (deposit_type in ('none', 'fixed', 'percentage')),
  add column if not exists deposit_fixed_kobo bigint,
  add column if not exists deposit_percentage numeric(5, 2),
  add column if not exists booking_mode text not null default 'instant'
    check (booking_mode in ('instant', 'approval')),
  add column if not exists is_in_store boolean not null default true,
  add column if not exists is_at_home boolean not null default false,
  add column if not exists is_published boolean not null default false;

create unique index if not exists idx_services_provider_slug
  on public.services(provider_id, slug)
  where provider_id is not null and slug is not null;

create index if not exists idx_services_provider_published
  on public.services(provider_id, is_published, is_active);

create index if not exists idx_services_category_published
  on public.services(category_id, is_published, is_active);

create table if not exists public.service_staff (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references public.services(id) on delete cascade,
  provider_member_id uuid not null references public.provider_members(id) on delete cascade,
  location_id uuid references public.provider_locations(id) on delete cascade,
  created_at timestamptz not null default timezone('utc'::text, now()),
  unique (service_id, provider_member_id, location_id)
);

create table if not exists public.portfolio_media (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  service_id uuid references public.services(id) on delete set null,
  media_type text not null default 'image'
    check (media_type in ('image', 'video')),
  storage_path text,
  public_url text not null,
  caption text,
  sort_order integer not null default 0,
  moderation_status text not null default 'pending'
    check (moderation_status in ('pending', 'approved', 'rejected')),
  is_cover boolean not null default false,
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now())
);

create index if not exists idx_portfolio_media_provider_mod
  on public.portfolio_media(provider_id, moderation_status, sort_order);

-- ---------------------------------------------------------------------------
-- 6. Updated-at Triggers for Phase 3 Tables
-- ---------------------------------------------------------------------------

drop trigger if exists update_marketplace_areas_updated_at on public.marketplace_areas;
create trigger update_marketplace_areas_updated_at
  before update on public.marketplace_areas
  for each row execute function public.update_updated_at_column();

drop trigger if exists update_service_categories_updated_at on public.service_categories;
create trigger update_service_categories_updated_at
  before update on public.service_categories
  for each row execute function public.update_updated_at_column();

drop trigger if exists update_providers_updated_at on public.providers;
create trigger update_providers_updated_at
  before update on public.providers
  for each row execute function public.update_updated_at_column();

drop trigger if exists update_provider_members_updated_at on public.provider_members;
create trigger update_provider_members_updated_at
  before update on public.provider_members
  for each row execute function public.update_updated_at_column();

drop trigger if exists update_provider_locations_updated_at on public.provider_locations;
create trigger update_provider_locations_updated_at
  before update on public.provider_locations
  for each row execute function public.update_updated_at_column();

drop trigger if exists update_provider_service_areas_updated_at on public.provider_service_areas;
create trigger update_provider_service_areas_updated_at
  before update on public.provider_service_areas
  for each row execute function public.update_updated_at_column();

drop trigger if exists update_provider_verifications_updated_at on public.provider_verifications;
create trigger update_provider_verifications_updated_at
  before update on public.provider_verifications
  for each row execute function public.update_updated_at_column();

drop trigger if exists update_portfolio_media_updated_at on public.portfolio_media;
create trigger update_portfolio_media_updated_at
  before update on public.portfolio_media
  for each row execute function public.update_updated_at_column();

-- ---------------------------------------------------------------------------
-- 7. Launch Configuration Data (Taxonomy & Lagos Areas — Not Fake Providers)
-- ---------------------------------------------------------------------------

insert into public.service_categories (name, slug, description, icon, sort_order, is_active)
values
  ('Barbershops & Barbers', 'barbershops-barbers', 'Precision haircuts, fades, beard sculpting, and hot-towel shaves.', 'scissors', 1, true),
  ('Hair Salons & Stylists', 'hair-salons-stylists', 'Braids, weaves, silk presses, locs, colouring, and hair treatments.', 'sparkles', 2, true),
  ('Spas & Skincare', 'spas-skincare', 'Facials, body scrubs, steaming, and restorative skin therapy.', 'droplets', 3, true),
  ('Nail Technicians & Salons', 'nail-technicians-salons', 'Manicures, pedicures, acrylics, BIAB, and gel nail art.', 'hand', 4, true),
  ('Massage Therapy', 'massage-therapy', 'Deep tissue, Swedish, hot stone, and sports recovery massage.', 'heart', 5, true),
  ('Makeup Artists', 'makeup-artists', 'Bridal, editorial, soft-glam, and event makeup.', 'palette', 6, true),
  ('Lash & Brow', 'lash-brow', 'Lash extensions, lifts, brow lamination, and microblading.', 'eye', 7, true)
on conflict (slug) do nothing;

insert into public.marketplace_areas (city, area, slug, state, country, latitude, longitude, sort_order, is_active)
values
  ('Lagos', 'Lekki Phase 1', 'lagos-lekki-phase-1', 'Lagos', 'NG', 6.447400, 3.472300, 1, true),
  ('Lagos', 'Victoria Island', 'lagos-victoria-island', 'Lagos', 'NG', 6.428100, 3.421900, 2, true),
  ('Lagos', 'Ikoyi', 'lagos-ikoyi', 'Lagos', 'NG', 6.454900, 3.434600, 3, true),
  ('Lagos', 'Ikeja', 'lagos-ikeja', 'Lagos', 'NG', 6.601800, 3.351500, 4, true),
  ('Lagos', 'Yaba', 'lagos-yaba', 'Lagos', 'NG', 6.509500, 3.371100, 5, true),
  ('Lagos', 'Surulere', 'lagos-surulere', 'Lagos', 'NG', 6.496900, 3.353400, 6, true),
  ('Lagos', 'Ajah', 'lagos-ajah', 'Lagos', 'NG', 6.469800, 3.585200, 7, true),
  ('Lagos', 'Gbagada', 'lagos-gbagada', 'Lagos', 'NG', 6.556900, 3.386900, 8, true)
on conflict (slug) do nothing;
