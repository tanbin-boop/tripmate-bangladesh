-- Split from supabase/guides_admin.sql (canonical, unchanged).
-- Section: Guide write protection: only admins can change verification and visibility
-- Run files in numeric order, or paste the canonical file instead.

-- ---------------------------------------------------------------------------
-- Guide write protection: only admins can change verification and visibility
-- ---------------------------------------------------------------------------
create or replace function public.protect_guide_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if old.verification_status = 'rejected' and new.verification_status = 'pending' then
      new.verification_notes := null;
      new.verified_at := null;
      new.verified_by := null;
    else
      new.verification_status := old.verification_status;
      new.verification_notes := old.verification_notes;
      new.verified_at := old.verified_at;
      new.verified_by := old.verified_by;
    end if;

    new.is_active := old.is_active;
    new.is_hidden := old.is_hidden;
    new.profile_views := old.profile_views;
  end if;
  return new;
end;
$$;

drop trigger if exists guide_profiles_protect_columns on public.guide_profiles;
create trigger guide_profiles_protect_columns
  before update on public.guide_profiles
  for each row execute function public.protect_guide_columns();

