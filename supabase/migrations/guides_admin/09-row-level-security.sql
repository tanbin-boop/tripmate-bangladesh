-- Split from supabase/guides_admin.sql (canonical, unchanged).
-- Section: Row Level Security
-- Run files in numeric order, or paste the canonical file instead.

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.guide_profiles enable row level security;
alter table public.guide_service_areas enable row level security;
alter table public.guide_services enable row level security;
alter table public.guide_verification_documents enable row level security;
alter table public.guide_availability enable row level security;
alter table public.guide_bookings enable row level security;
alter table public.reviews enable row level security;
alter table public.notifications enable row level security;
alter table public.reports enable row level security;
alter table public.admin_audit_logs enable row level security;

-- Profiles
drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert to authenticated
  with check (auth.uid() = id and role = 'user' and account_status = 'active');

drop policy if exists "Admins update profiles" on public.profiles;
create policy "Admins update profiles"
  on public.profiles for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- User roles
drop policy if exists "Users view own roles" on public.user_roles;
create policy "Users view own roles"
  on public.user_roles for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "Admins manage non-admin roles" on public.user_roles;
create policy "Admins manage non-admin roles"
  on public.user_roles for all to authenticated
  using (public.is_admin() and role in ('traveler', 'guide'))
  with check (public.is_admin() and role in ('traveler', 'guide'));

drop policy if exists "Users can join guide role" on public.user_roles;
create policy "Users can join guide role"
  on public.user_roles for insert to authenticated
  with check (user_id = auth.uid() and role = 'guide' and public.is_active_user());

-- Guide profiles
drop policy if exists "Public can view approved guides" on public.guide_profiles;
create policy "Public can view approved guides"
  on public.guide_profiles for select to anon, authenticated
  using (
    verification_status = 'approved'
    and is_active
    and not is_hidden
    and public.is_active_account(user_id)
  );

drop policy if exists "Guides view own profile" on public.guide_profiles;
create policy "Guides view own profile"
  on public.guide_profiles for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "Guides insert own profile" on public.guide_profiles;
create policy "Guides insert own profile"
  on public.guide_profiles for insert to authenticated
  with check (
    user_id = auth.uid()
    and verification_status = 'pending'
    and not is_hidden
    and public.is_active_user()
  );

drop policy if exists "Guides update own profile" on public.guide_profiles;
create policy "Guides update own profile"
  on public.guide_profiles for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and public.is_active_user());

drop policy if exists "Admins manage guide profiles" on public.guide_profiles;
create policy "Admins manage guide profiles"
  on public.guide_profiles for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Guide service areas
drop policy if exists "Public can view guide service areas" on public.guide_service_areas;
create policy "Public can view guide service areas"
  on public.guide_service_areas for select to anon, authenticated
  using (public.is_public_guide(guide_id));

drop policy if exists "Guides manage own service areas" on public.guide_service_areas;
create policy "Guides manage own service areas"
  on public.guide_service_areas for all to authenticated
  using (public.owns_guide(guide_id) and public.is_active_user())
  with check (public.owns_guide(guide_id) and public.is_active_user());

drop policy if exists "Admins manage guide service areas" on public.guide_service_areas;
create policy "Admins manage guide service areas"
  on public.guide_service_areas for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Guide services
drop policy if exists "Public can view active guide services" on public.guide_services;
create policy "Public can view active guide services"
  on public.guide_services for select to anon, authenticated
  using (is_active and public.is_public_guide(guide_id));

drop policy if exists "Guides manage own services" on public.guide_services;
create policy "Guides manage own services"
  on public.guide_services for all to authenticated
  using (public.owns_guide(guide_id) and public.is_active_user())
  with check (public.owns_guide(guide_id) and public.is_active_user());

drop policy if exists "Admins manage guide services" on public.guide_services;
create policy "Admins manage guide services"
  on public.guide_services for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Verification documents
drop policy if exists "Guides view own documents" on public.guide_verification_documents;
create policy "Guides view own documents"
  on public.guide_verification_documents for select to authenticated
  using (public.owns_guide(guide_id));

drop policy if exists "Guides upload own documents" on public.guide_verification_documents;
create policy "Guides upload own documents"
  on public.guide_verification_documents for insert to authenticated
  with check (public.owns_guide(guide_id) and public.is_active_user());

drop policy if exists "Admins manage verification documents" on public.guide_verification_documents;
create policy "Admins manage verification documents"
  on public.guide_verification_documents for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Availability
drop policy if exists "Public can view guide availability" on public.guide_availability;
create policy "Public can view guide availability"
  on public.guide_availability for select to anon, authenticated
  using (public.is_public_guide(guide_id) and date >= current_date);

drop policy if exists "Guides manage own availability" on public.guide_availability;
create policy "Guides manage own availability"
  on public.guide_availability for all to authenticated
  using (public.owns_guide(guide_id) and public.is_active_user())
  with check (public.owns_guide(guide_id) and public.is_active_user());

drop policy if exists "Admins manage guide availability" on public.guide_availability;
create policy "Admins manage guide availability"
  on public.guide_availability for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Bookings
drop policy if exists "Travelers view own guide bookings" on public.guide_bookings;
create policy "Travelers view own guide bookings"
  on public.guide_bookings for select to authenticated
  using (traveler_id = auth.uid() or public.owns_guide(guide_id) or public.is_admin());

-- Bookings are written through the security-definer RPCs below so status
-- transitions, pricing, overlaps, and notifications stay consistent.
drop policy if exists "Travelers create own guide bookings" on public.guide_bookings;
drop policy if exists "Guides update own bookings" on public.guide_bookings;
drop policy if exists "Travelers cancel own guide bookings" on public.guide_bookings;

drop policy if exists "Admins manage guide bookings" on public.guide_bookings;
create policy "Admins manage guide bookings"
  on public.guide_bookings for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Reviews
drop policy if exists "Public can view published reviews" on public.reviews;
create policy "Public can view published reviews"
  on public.reviews for select to anon, authenticated
  using (status = 'published' and public.is_public_guide(guide_id));

-- Reviews are written through public.submit_guide_review() so the reviewer
-- name and guide notification cannot be bypassed with a direct insert.
drop policy if exists "Travelers review completed bookings" on public.reviews;

drop policy if exists "Guides view own reviews" on public.reviews;
create policy "Guides view own reviews"
  on public.reviews for select to authenticated
  using (public.owns_guide(guide_id) or public.is_admin());

drop policy if exists "Admins manage reviews" on public.reviews;
create policy "Admins manage reviews"
  on public.reviews for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Notifications
drop policy if exists "Users view own notifications" on public.notifications;
create policy "Users view own notifications"
  on public.notifications for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "Users update own notifications" on public.notifications;
create policy "Users update own notifications"
  on public.notifications for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Admins create notifications" on public.notifications;
create policy "Admins create notifications"
  on public.notifications for insert to authenticated
  with check (public.is_admin());

-- Reports
drop policy if exists "Users create own reports" on public.reports;
create policy "Users create own reports"
  on public.reports for insert to authenticated
  with check (reporter_id = auth.uid() and status = 'open');

drop policy if exists "Users view own reports" on public.reports;
create policy "Users view own reports"
  on public.reports for select to authenticated
  using (reporter_id = auth.uid() or public.is_admin());

drop policy if exists "Admins manage reports" on public.reports;
create policy "Admins manage reports"
  on public.reports for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Audit logs: readable and append-only for admins
drop policy if exists "Admins view audit logs" on public.admin_audit_logs;
create policy "Admins view audit logs"
  on public.admin_audit_logs for select to authenticated
  using (public.is_admin());

drop policy if exists "Admins insert audit logs" on public.admin_audit_logs;
create policy "Admins insert audit logs"
  on public.admin_audit_logs for insert to authenticated
  with check (public.is_admin());

