-- Split from supabase/guides_admin.sql (canonical, unchanged).
-- Section: Reviews (Phase F)
-- Run files in numeric order, or paste the canonical file instead.

-- ---------------------------------------------------------------------------
-- Reviews (Phase F)
-- ---------------------------------------------------------------------------
create or replace function public.submit_guide_review(
  p_booking_id uuid,
  p_rating integer,
  p_comment text default null
)
returns public.reviews
language plpgsql
security definer
set search_path = public
as $$
declare
  v_booking public.guide_bookings%rowtype;
  v_review public.reviews%rowtype;
  v_reviewer_name text;
  v_guide_user uuid;
begin
  if auth.uid() is null then
    raise exception 'Please sign in to leave a review.';
  end if;

  select *
  into v_booking
  from public.guide_bookings
  where id = p_booking_id
  for update;

  if not found or v_booking.traveler_id <> auth.uid() then
    raise exception 'You cannot review this booking.';
  end if;

  if v_booking.status <> 'completed' then
    raise exception 'You can review a trip after it is completed.';
  end if;

  if p_rating is null or p_rating < 1 or p_rating > 5 then
    raise exception 'Choose a rating from 1 to 5.';
  end if;

  if exists (
    select 1 from public.reviews where booking_id = p_booking_id
  ) then
    raise exception 'You already reviewed this booking.';
  end if;

  select coalesce(nullif(trim(p.full_name), ''), 'A traveller')
  into v_reviewer_name
  from public.profiles p
  where p.id = auth.uid();

  insert into public.reviews (
    booking_id,
    guide_id,
    traveler_id,
    rating,
    comment,
    reviewer_name,
    status
  )
  values (
    p_booking_id,
    v_booking.guide_id,
    auth.uid(),
    p_rating,
    nullif(trim(p_comment), ''),
    coalesce(v_reviewer_name, 'A traveller'),
    'published'
  )
  returning * into v_review;

  select user_id
  into v_guide_user
  from public.guide_profiles
  where id = v_booking.guide_id;

  insert into public.notifications (user_id, type, title, body, link)
  values (
    v_guide_user,
    'booking_update',
    'New review',
    format(
      '%s left a %s-star review for %s.',
      coalesce(v_reviewer_name, 'A traveller'),
      p_rating,
      coalesce(v_booking.service_title, 'your guide service')
    ),
    '/guides/' || v_booking.guide_id::text
  );

  return v_review;
end;
$$;

