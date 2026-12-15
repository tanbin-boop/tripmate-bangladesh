-- Split from supabase/guides_admin.sql (canonical, unchanged).
-- Section: Guide self-service and admin review RPCs
-- Run files in numeric order, or paste the canonical file instead.

-- ---------------------------------------------------------------------------
-- Guide self-service and admin review RPCs
-- ---------------------------------------------------------------------------
create or replace function public.save_guide_profile(
  p_display_name text,
  p_full_name text,
  p_phone text,
  p_bio text,
  p_base_location text,
  p_languages text[],
  p_specialties text[],
  p_years_experience integer,
  p_qualifications text,
  p_profile_photo_url text,
  p_cover_photo_url text,
  p_service_areas text[]
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  target_guide_id uuid;
begin
  if auth.uid() is null or not public.is_active_user() then
    raise exception 'not authorized';
  end if;

  if coalesce(trim(p_display_name), '') = '' or coalesce(trim(p_full_name), '') = '' then
    raise exception 'display name and full name are required';
  end if;

  insert into public.guide_profiles (
    user_id,
    display_name,
    full_name,
    phone,
    bio,
    base_location,
    languages,
    specialties,
    years_experience,
    qualifications,
    profile_photo_url,
    cover_photo_url
  )
  values (
    auth.uid(),
    trim(p_display_name),
    trim(p_full_name),
    nullif(trim(p_phone), ''),
    nullif(trim(p_bio), ''),
    nullif(trim(p_base_location), ''),
    coalesce(p_languages, '{}'),
    coalesce(p_specialties, '{}'),
    greatest(coalesce(p_years_experience, 0), 0),
    nullif(trim(p_qualifications), ''),
    nullif(trim(p_profile_photo_url), ''),
    nullif(trim(p_cover_photo_url), '')
  )
  on conflict (user_id) do update set
    display_name = excluded.display_name,
    full_name = excluded.full_name,
    phone = excluded.phone,
    bio = excluded.bio,
    base_location = excluded.base_location,
    languages = excluded.languages,
    specialties = excluded.specialties,
    years_experience = excluded.years_experience,
    qualifications = excluded.qualifications,
    profile_photo_url = excluded.profile_photo_url,
    cover_photo_url = excluded.cover_photo_url,
    updated_at = now()
  returning id into target_guide_id;

  delete from public.guide_service_areas where guide_id = target_guide_id;

  insert into public.guide_service_areas (guide_id, destination_slug)
  select target_guide_id, slug
  from (
    select distinct unnest(coalesce(p_service_areas, '{}')) as slug
  ) incoming
  where exists (
    select 1 from public.destinations d where d.slug = incoming.slug
  );

  return target_guide_id;
end;
$$;

drop function if exists public.admin_review_guide(uuid, text, text);

create or replace function public.admin_review_guide(
  target_guide uuid,
  decision text,
  p_notes text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  guide_user uuid;
  current_status text;
  notification_title text;
  notification_body text;
begin
  if not public.is_admin() then
    raise exception 'not authorized';
  end if;

  if decision not in ('approved', 'rejected', 'under_review') then
    raise exception 'invalid decision';
  end if;

  select user_id, verification_status
  into guide_user, current_status
  from public.guide_profiles
  where id = target_guide
  for update;

  if guide_user is null then
    raise exception 'guide not found';
  end if;

  update public.guide_profiles
  set verification_status = decision,
      verification_notes = nullif(trim(p_notes), ''),
      verified_at = now(),
      verified_by = auth.uid(),
      is_active = case when decision = 'approved' then true else is_active end,
      updated_at = now()
  where id = target_guide;

  if decision = 'approved' then
    insert into public.user_roles (user_id, role)
    values (guide_user, 'guide')
    on conflict do nothing;

    update public.guide_verification_documents
    set status = 'approved',
        reviewed_at = now(),
        reviewed_by = auth.uid()
    where guide_id = target_guide
      and status = 'pending';
  elsif decision = 'rejected' then
    update public.guide_verification_documents
    set status = 'rejected',
        notes = coalesce(nullif(trim(p_notes), ''), notes),
        reviewed_at = now(),
        reviewed_by = auth.uid()
    where guide_id = target_guide
      and status = 'pending';
  end if;

  notification_title := case decision
    when 'approved' then 'Guide application approved'
    when 'rejected' then 'Guide application needs changes'
    else 'Guide application under review'
  end;

  notification_body := coalesce(
    nullif(trim(p_notes), ''),
    case decision
      when 'approved' then 'Your guide profile is approved and can appear in the marketplace.'
      when 'rejected' then 'Review the notes and resubmit your application.'
      else 'TripMate staff are reviewing your application.'
    end
  );

  insert into public.notifications (user_id, type, title, body, link)
  values (guide_user, 'verification', notification_title, notification_body, '/guide/verification');

  insert into public.admin_audit_logs
    (admin_id, action, resource_type, resource_id, before_value, after_value)
  values (
    auth.uid(),
    'review_guide',
    'guide_profile',
    target_guide::text,
    jsonb_build_object('verification_status', current_status),
    jsonb_build_object('verification_status', decision, 'notes', p_notes)
  );
end;
$$;

