-- Split from supabase/guides_admin.sql (canonical, unchanged).
-- Section: Updated-at triggers
-- Run files in numeric order, or paste the canonical file instead.

-- ---------------------------------------------------------------------------
-- Updated-at triggers
-- ---------------------------------------------------------------------------
drop trigger if exists guide_profiles_set_updated_at on public.guide_profiles;
create trigger guide_profiles_set_updated_at
  before update on public.guide_profiles
  for each row execute function public.set_updated_at();

drop trigger if exists guide_services_set_updated_at on public.guide_services;
create trigger guide_services_set_updated_at
  before update on public.guide_services
  for each row execute function public.set_updated_at();

drop trigger if exists guide_bookings_set_updated_at on public.guide_bookings;
create trigger guide_bookings_set_updated_at
  before update on public.guide_bookings
  for each row execute function public.set_updated_at();

drop trigger if exists reviews_set_updated_at on public.reviews;
create trigger reviews_set_updated_at
  before update on public.reviews
  for each row execute function public.set_updated_at();

