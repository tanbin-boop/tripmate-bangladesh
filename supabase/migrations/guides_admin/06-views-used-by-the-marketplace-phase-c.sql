-- Split from supabase/guides_admin.sql (canonical, unchanged).
-- Section: Views used by the marketplace (Phase C)
-- Run files in numeric order, or paste the canonical file instead.

-- ---------------------------------------------------------------------------
-- Views used by the marketplace (Phase C)
-- ---------------------------------------------------------------------------
create or replace view public.guide_ratings
with (security_invoker = true) as
select
  guide_id,
  count(*)::integer as review_count,
  round(avg(rating)::numeric, 2) as average_rating
from public.reviews
where status = 'published'
group by guide_id;

create or replace view public.guide_starting_prices
with (security_invoker = true) as
select guide_id, min(price_bdt)::integer as starting_price_bdt
from public.guide_services
where is_active
group by guide_id;

drop view if exists public.guide_directory;

create view public.guide_directory
with (security_invoker = true) as
select
  g.id,
  g.display_name,
  g.bio,
  g.base_location,
  g.languages,
  g.specialties,
  g.years_experience,
  g.qualifications,
  g.profile_photo_url,
  g.cover_photo_url,
  g.verification_status,
  g.is_active,
  g.is_hidden,
  g.profile_views,
  coalesce(r.average_rating, 0) as average_rating,
  coalesce(r.review_count, 0) as review_count,
  p.starting_price_bdt
from public.guide_profiles g
left join public.guide_ratings r on r.guide_id = g.id
left join public.guide_starting_prices p on p.guide_id = g.id;

