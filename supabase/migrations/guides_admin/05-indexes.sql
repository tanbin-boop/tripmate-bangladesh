-- Split from supabase/guides_admin.sql (canonical, unchanged).
-- Section: Indexes
-- Run files in numeric order, or paste the canonical file instead.

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------
create index if not exists guide_profiles_user_id_idx on public.guide_profiles (user_id);
create index if not exists guide_profiles_public_idx
  on public.guide_profiles (verification_status, is_active, is_hidden);
create index if not exists guide_service_areas_destination_idx
  on public.guide_service_areas (destination_slug);
create index if not exists guide_services_guide_id_idx on public.guide_services (guide_id);
create index if not exists guide_services_active_idx on public.guide_services (guide_id, is_active);
create index if not exists guide_verification_documents_guide_idx
  on public.guide_verification_documents (guide_id);
create index if not exists guide_availability_guide_date_idx
  on public.guide_availability (guide_id, date);
create index if not exists guide_bookings_traveler_idx on public.guide_bookings (traveler_id);
create index if not exists guide_bookings_guide_idx on public.guide_bookings (guide_id);
create index if not exists guide_bookings_dates_idx on public.guide_bookings (start_date, end_date);
create index if not exists guide_bookings_status_idx
  on public.guide_bookings (guide_id, status, created_at desc);
create index if not exists guide_bookings_trip_idx on public.guide_bookings (trip_id);
create unique index if not exists budget_items_guide_booking_idx
  on public.budget_items (guide_booking_id)
  where guide_booking_id is not null;
create index if not exists reviews_guide_idx on public.reviews (guide_id, status);
create index if not exists notifications_user_idx on public.notifications (user_id, read_at);
create index if not exists reports_status_idx on public.reports (status, created_at desc);
create index if not exists admin_audit_logs_created_idx on public.admin_audit_logs (created_at desc);

