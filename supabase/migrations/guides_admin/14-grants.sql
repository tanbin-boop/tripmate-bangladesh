-- Split from supabase/guides_admin.sql (canonical, unchanged).
-- Section: Grants
-- Run files in numeric order, or paste the canonical file instead.

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;

grant execute on function public.is_admin() to authenticated;
grant execute on function public.has_role(text) to authenticated;
grant execute on function public.is_active_user() to authenticated;
grant execute on function public.is_active_account(uuid) to anon, authenticated;
grant execute on function public.is_public_guide(uuid) to anon, authenticated;
grant execute on function public.owns_guide(uuid) to authenticated;
grant execute on function public.log_admin_action(text, text, text, jsonb, jsonb) to authenticated;
grant execute on function public.save_guide_profile(text, text, text, text, text, text[], text[], integer, text, text, text, text[]) to authenticated;
grant execute on function public.admin_review_guide(uuid, text, text) to authenticated;
grant execute on function public.create_guide_booking(
  uuid, uuid, date, date, time, integer, uuid, text, text
) to authenticated;
grant execute on function public.respond_to_guide_booking(uuid, text, text) to authenticated;
grant execute on function public.cancel_guide_booking(uuid) to authenticated;
grant execute on function public.submit_guide_review(uuid, integer, text) to authenticated;

grant select on public.guide_profiles to anon, authenticated;
grant select on public.guide_service_areas to anon, authenticated;
grant select on public.guide_services to anon, authenticated;
grant select on public.guide_availability to anon, authenticated;
grant select on public.reviews to anon, authenticated;
grant select on public.guide_ratings to anon, authenticated;
grant select on public.guide_starting_prices to anon, authenticated;
grant select on public.guide_directory to anon, authenticated;

grant select, insert, update, delete on public.user_roles to authenticated;
grant select, insert, update, delete on public.guide_profiles to authenticated;
grant select, insert, update, delete on public.guide_service_areas to authenticated;
grant select, insert, update, delete on public.guide_services to authenticated;
grant select, insert, update, delete on public.guide_verification_documents to authenticated;
grant select, insert, update, delete on public.guide_availability to authenticated;
grant select, insert, update, delete on public.guide_bookings to authenticated;
grant select, insert, update, delete on public.reviews to authenticated;
grant select, insert, update on public.notifications to authenticated;
grant select, insert, update on public.reports to authenticated;
grant select, insert on public.admin_audit_logs to authenticated;
grant insert, update, delete on public.destinations to authenticated;

