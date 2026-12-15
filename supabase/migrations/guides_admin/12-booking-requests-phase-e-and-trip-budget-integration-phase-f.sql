-- Split from supabase/guides_admin.sql (canonical, unchanged).
-- Section: Booking requests (Phase E) and trip budget integration (Phase F)
-- Run files in numeric order, or paste the canonical file instead.

-- ---------------------------------------------------------------------------
-- Booking requests (Phase E) and trip budget integration (Phase F)
-- ---------------------------------------------------------------------------
drop function if exists public.create_guide_booking(
  uuid, uuid, date, date, time, integer, text, text
);

create or replace function public.create_guide_booking(
  p_guide_id uuid,
  p_service_id uuid,
  p_start_date date,
  p_end_date date,
  p_start_time time,
  p_travellers integer,
  p_trip_id uuid default null,
  p_destination_slug text default null,
  p_conditions text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_guide_user uuid;
  v_guide_name text;
  v_service public.guide_services%rowtype;
  v_booking_id uuid;
  v_traveler_name text;
  v_traveler_phone text;
  v_total integer;
begin
  if auth.uid() is null then
    raise exception 'Please sign in to request a booking.';
  end if;

  if not public.is_active_user() then
    raise exception 'Your account is not active.';
  end if;

  if not public.is_public_guide(p_guide_id) then
    raise exception 'This guide is not accepting booking requests.';
  end if;

  select user_id, display_name
  into v_guide_user, v_guide_name
  from public.guide_profiles
  where id = p_guide_id;

  if v_guide_user = auth.uid() then
    raise exception 'You cannot book your own guide profile.';
  end if;

  if p_start_date is null or p_end_date is null then
    raise exception 'Choose your travel dates.';
  end if;

  if p_start_date < current_date then
    raise exception 'Choose a start date from today onward.';
  end if;

  if p_end_date < p_start_date then
    raise exception 'The end date must be on or after the start date.';
  end if;

  if p_travellers is null or p_travellers < 1 then
    raise exception 'Choose at least one traveller.';
  end if;

  select *
  into v_service
  from public.guide_services
  where id = p_service_id
    and guide_id = p_guide_id
    and is_active;

  if not found then
    raise exception 'Choose one of the guide''s active services.';
  end if;

  if p_travellers < v_service.min_people or p_travellers > v_service.max_people then
    raise exception 'This service accepts % to % travellers.',
      v_service.min_people, v_service.max_people;
  end if;

  if p_trip_id is not null and not exists (
    select 1 from public.trips where id = p_trip_id and user_id = auth.uid()
  ) then
    raise exception 'Choose one of your saved trips.';
  end if;

  if p_destination_slug is not null and not exists (
    select 1 from public.destinations where slug = p_destination_slug
  ) then
    raise exception 'Choose a valid destination.';
  end if;

  if exists (
    select 1
    from public.guide_availability
    where guide_id = p_guide_id
      and status = 'unavailable'
      and date between p_start_date and p_end_date
  ) then
    raise exception 'The guide is unavailable on one or more of those dates.';
  end if;

  if exists (
    select 1
    from public.guide_bookings
    where guide_id = p_guide_id
      and status in ('accepted', 'confirmed')
      and daterange(start_date, end_date, '[]')
        && daterange(p_start_date, p_end_date, '[]')
  ) then
    raise exception 'Those dates are already booked.';
  end if;

  if exists (
    select 1
    from public.guide_bookings
    where traveler_id = auth.uid()
      and guide_id = p_guide_id
      and service_id = p_service_id
      and start_date = p_start_date
      and end_date = p_end_date
      and status = 'pending'
  ) then
    raise exception 'You already have a pending request for those dates.';
  end if;

  select
    coalesce(nullif(trim(p.full_name), ''), 'A traveller'),
    nullif(trim(p.phone), '')
  into v_traveler_name, v_traveler_phone
  from public.profiles p
  where p.id = auth.uid();

  v_traveler_name := coalesce(v_traveler_name, 'A traveller');

  v_total := case
    when v_service.pricing_type = 'per_person'
      then v_service.price_bdt * p_travellers
    else v_service.price_bdt
  end;

  insert into public.guide_bookings (
    traveler_id,
    guide_id,
    service_id,
    destination_slug,
    trip_id,
    start_date,
    end_date,
    start_time,
    travellers,
    agreed_price_bdt,
    conditions,
    status,
    traveler_name,
    traveler_phone,
    service_title
  )
  values (
    auth.uid(),
    p_guide_id,
    p_service_id,
    p_destination_slug,
    p_trip_id,
    p_start_date,
    p_end_date,
    p_start_time,
    p_travellers,
    v_total,
    nullif(trim(p_conditions), ''),
    'pending',
    v_traveler_name,
    v_traveler_phone,
    v_service.title
  )
  returning id into v_booking_id;

  insert into public.notifications (user_id, type, title, body, link)
  values (
    v_guide_user,
    'booking_request',
    'New booking request',
    format(
      '%s requested %s from %s to %s.',
      v_traveler_name,
      v_service.title,
      to_char(p_start_date, 'DD Mon YYYY'),
      to_char(p_end_date, 'DD Mon YYYY')
    ),
    '/guide/bookings'
  );

  return v_booking_id;
end;
$$;

create or replace function public.sync_guide_booking_budget(p_booking_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_booking public.guide_bookings%rowtype;
  v_label text;
begin
  select *
  into v_booking
  from public.guide_bookings
  where id = p_booking_id;

  if not found or v_booking.trip_id is null then
    return;
  end if;

  if v_booking.status in ('accepted', 'confirmed', 'completed') then
    v_label := 'Guide: ' || coalesce(v_booking.service_title, 'booking');

    update public.budget_items
    set category = 'guide',
        label = v_label,
        amount = v_booking.agreed_price_bdt
    where guide_booking_id = v_booking.id;

    if not found then
      insert into public.budget_items (
        trip_id,
        category,
        label,
        amount,
        guide_booking_id
      )
      values (
        v_booking.trip_id,
        'guide',
        v_label,
        v_booking.agreed_price_bdt,
        v_booking.id
      );
    end if;
  else
    delete from public.budget_items
    where guide_booking_id = v_booking.id;
  end if;

  update public.trips t
  set budget = (
        select coalesce(sum(b.amount), 0)
        from public.budget_items b
        where b.trip_id = t.id
      ),
      updated_at = now()
  where t.id = v_booking.trip_id;
end;
$$;

revoke all on function public.sync_guide_booking_budget(uuid) from public;

create or replace function public.respond_to_guide_booking(
  p_booking_id uuid,
  p_decision text,
  p_response text default null
)
returns public.guide_bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_booking public.guide_bookings%rowtype;
  v_guide_name text;
  v_title text;
  v_body text;
begin
  if auth.uid() is null then
    raise exception 'Please sign in to update a booking.';
  end if;

  if p_decision not in ('accepted', 'rejected', 'completed', 'cancelled') then
    raise exception 'Unknown booking action.';
  end if;

  select *
  into v_booking
  from public.guide_bookings
  where id = p_booking_id
  for update;

  if not found then
    raise exception 'Booking not found.';
  end if;

  if not (public.owns_guide(v_booking.guide_id) or public.is_admin()) then
    raise exception 'You cannot update this booking.';
  end if;

  if p_decision = 'accepted' then
    if v_booking.status <> 'pending' then
      raise exception 'Only pending requests can be accepted.';
    end if;

    if exists (
      select 1
      from public.guide_availability
      where guide_id = v_booking.guide_id
        and status = 'unavailable'
        and date between v_booking.start_date and v_booking.end_date
    ) then
      raise exception 'Mark those dates available before accepting.';
    end if;

    begin
      update public.guide_bookings
      set status = 'accepted',
          guide_response = nullif(trim(p_response), ''),
          updated_at = now()
      where id = p_booking_id
      returning * into v_booking;
    exception
      when exclusion_violation then
        raise exception 'Those dates are already booked by another traveller.';
    end;
  elsif p_decision = 'rejected' then
    if v_booking.status <> 'pending' then
      raise exception 'Only pending requests can be declined.';
    end if;

    update public.guide_bookings
    set status = 'rejected',
        guide_response = nullif(trim(p_response), ''),
        updated_at = now()
    where id = p_booking_id
    returning * into v_booking;
  elsif p_decision = 'completed' then
    if v_booking.status not in ('accepted', 'confirmed') then
      raise exception 'Only accepted bookings can be completed.';
    end if;

    update public.guide_bookings
    set status = 'completed',
        guide_response = coalesce(nullif(trim(p_response), ''), guide_response),
        updated_at = now()
    where id = p_booking_id
    returning * into v_booking;
  else
    if v_booking.status not in ('accepted', 'confirmed') then
      raise exception 'Only accepted bookings can be cancelled.';
    end if;

    update public.guide_bookings
    set status = 'cancelled',
        guide_response = nullif(trim(p_response), ''),
        updated_at = now()
    where id = p_booking_id
    returning * into v_booking;
  end if;

  perform public.sync_guide_booking_budget(p_booking_id);

  select display_name
  into v_guide_name
  from public.guide_profiles
  where id = v_booking.guide_id;

  v_title := case p_decision
    when 'accepted' then 'Booking accepted'
    when 'rejected' then 'Booking declined'
    when 'completed' then 'Trip completed'
    else 'Booking cancelled'
  end;

  v_body := case p_decision
    when 'accepted' then format(
      '%s accepted your booking request for %s.',
      coalesce(v_guide_name, 'Your guide'),
      coalesce(v_booking.service_title, 'your guide service')
    )
    when 'rejected' then format(
      '%s declined your booking request for %s.',
      coalesce(v_guide_name, 'The guide'),
      coalesce(v_booking.service_title, 'your guide service')
    )
    when 'completed' then format(
      '%s marked your booking for %s as completed.',
      coalesce(v_guide_name, 'The guide'),
      coalesce(v_booking.service_title, 'your guide service')
    )
    else format(
      '%s cancelled the booking for %s.',
      coalesce(v_guide_name, 'The guide'),
      coalesce(v_booking.service_title, 'your guide service')
    )
  end;

  if v_booking.guide_response is not null then
    v_body := v_body || ' Note: ' || v_booking.guide_response;
  end if;

  insert into public.notifications (user_id, type, title, body, link)
  values (
    v_booking.traveler_id,
    'booking_update',
    v_title,
    v_body,
    '/bookings'
  );

  return v_booking;
end;
$$;

create or replace function public.cancel_guide_booking(p_booking_id uuid)
returns public.guide_bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_booking public.guide_bookings%rowtype;
  v_guide_user uuid;
  v_traveler_name text;
begin
  if auth.uid() is null then
    raise exception 'Please sign in to cancel a booking.';
  end if;

  select *
  into v_booking
  from public.guide_bookings
  where id = p_booking_id
  for update;

  if not found then
    raise exception 'Booking not found.';
  end if;

  if not (v_booking.traveler_id = auth.uid() or public.is_admin()) then
    raise exception 'You cannot cancel this booking.';
  end if;

  if v_booking.status not in ('pending', 'accepted', 'confirmed') then
    raise exception 'This booking can no longer be cancelled.';
  end if;

  update public.guide_bookings
  set status = 'cancelled',
      updated_at = now()
  where id = p_booking_id
  returning * into v_booking;

  perform public.sync_guide_booking_budget(p_booking_id);

  select user_id
  into v_guide_user
  from public.guide_profiles
  where id = v_booking.guide_id;

  v_traveler_name := coalesce(
    nullif(trim(v_booking.traveler_name), ''),
    'A traveller'
  );

  insert into public.notifications (user_id, type, title, body, link)
  values (
    v_guide_user,
    'booking_update',
    'Booking cancelled',
    format(
      '%s cancelled the booking for %s (%s to %s).',
      v_traveler_name,
      coalesce(v_booking.service_title, 'your guide service'),
      to_char(v_booking.start_date, 'DD Mon YYYY'),
      to_char(v_booking.end_date, 'DD Mon YYYY')
    ),
    '/guide/bookings'
  );

  return v_booking;
end;
$$;

