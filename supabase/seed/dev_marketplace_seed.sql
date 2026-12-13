-- SYNTHETIC DEVELOPMENT SEED DATA ONLY
-- Never run this file against production. Use only in local/dev/staging sandboxes
-- to test discovery, search filters, and provider profiles.

-- Note: Requires existing auth.users / profiles rows for owner_profile_id.
-- Replace the placeholder UUIDs below with local dev profile IDs before running.

/*
Example usage in local Supabase:

with owner as (
  select id from public.profiles limit 1
)
insert into public.providers (
  owner_profile_id, provider_type, display_name, slug, bio, status,
  verification_status, instant_book_enabled, at_home_enabled, published_at
)
select
  owner.id,
  'business',
  'Lagos Crown Grooming Lounge (Dev Sample)',
  'lagos-crown-grooming-dev',
  'Precision fades, beard care, and hot-towel rituals in Lekki Phase 1.',
  'approved',
  'verified',
  true,
  true,
  now()
from owner
on conflict (slug) do nothing;
*/
