-- TripMate Bangladesh — Guide marketplace and administrator foundation
-- Run this once in Supabase SQL Editor after supabase/setup.sql.
-- It is idempotent and safe to re-run.

begin;

-- ---------------------------------------------------------------------------
-- Extensions
-- ---------------------------------------------------------------------------
create extension if not exists pgcrypto;
create extension if not exists btree_gist;

-- ---------------------------------------------------------------------------
-- Profiles, roles and account status
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column if not exists account_status text not null default 'active';

alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check check (role in ('user', 'guide', 'admin'));

alter table public.profiles drop constraint if exists profiles_account_status_check;
alter table public.profiles
  add constraint profiles_account_status_check
  check (account_status in ('active', 'suspended', 'deactivated'));

create table if not exists public.user_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('traveler', 'guide', 'admin')),
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);

create index if not exists user_roles_role_idx on public.user_roles (role);

insert into public.user_roles (user_id, role)
select
  id,
  case
    when role = 'admin' then 'admin'
    when role = 'guide' then 'guide'
    else 'traveler'
  end
from public.profiles
on conflict do nothing;

-- ---------------------------------------------------------------------------
-- Helper functions
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.has_role(required_role text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = auth.uid() and role = required_role
  );
$$;

create or replace function public.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and account_status = 'active'
  );
$$;

create or replace function public.is_active_account(target uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = target and account_status = 'active'
  );
$$;

create or replace function public.log_admin_action(
  action text,
  resource_type text,
  resource_id text default null,
  before_value jsonb default null,
  after_value jsonb default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'not authorized';
  end if;

  insert into public.admin_audit_logs
    (admin_id, action, resource_type, resource_id, before_value, after_value)
  values
    (auth.uid(), action, resource_type, resource_id, before_value, after_value);
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;

  insert into public.user_roles (user_id, role)
  values (new.id, 'traveler')
  on conflict do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.protect_profile_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.role := old.role;
    new.account_status := old.account_status;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_protect_columns on public.profiles;
create trigger profiles_protect_columns
  before update on public.profiles
  for each row execute function public.protect_profile_columns();

-- ---------------------------------------------------------------------------
-- Guide tables
-- ---------------------------------------------------------------------------
create table if not exists public.guide_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  display_name text not null,
  full_name text not null,
  phone text,
  bio text,
  base_location text,
  languages text[] not null default '{}',
  specialties text[] not null default '{}',
  years_experience integer not null default 0 check (years_experience >= 0),
  qualifications text,
  profile_photo_url text,
  cover_photo_url text,
  verification_status text not null default 'pending'
    check (verification_status in ('pending', 'under_review', 'approved', 'rejected', 'suspended')),
  verification_notes text,
  verified_at timestamptz,
  verified_by uuid references auth.users(id) on delete set null,
  is_active boolean not null default true,
  is_hidden boolean not null default false,
  profile_views integer not null default 0 check (profile_views >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.is_public_guide(target uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.guide_profiles g
    join public.profiles p on p.id = g.user_id
    where g.id = target
      and g.verification_status = 'approved'
      and g.is_active
      and not g.is_hidden
      and p.account_status = 'active'
  );
$$;

create or replace function public.owns_guide(target uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.guide_profiles
    where id = target and user_id = auth.uid()
  );
$$;

create table if not exists public.guide_service_areas (
  guide_id uuid not null references public.guide_profiles(id) on delete cascade,
  destination_slug text not null references public.destinations(slug)
    on update cascade on delete cascade,
  primary key (guide_id, destination_slug)
);

create table if not exists public.guide_services (
  id uuid primary key default gen_random_uuid(),
  guide_id uuid not null references public.guide_profiles(id) on delete cascade,
  title text not null,
  description text,
  pricing_type text not null
    check (pricing_type in ('hourly', 'half_day', 'full_day', 'per_person', 'custom')),
  price_bdt integer not null check (price_bdt >= 0),
  duration_hours numeric(5, 2) check (duration_hours is null or duration_hours > 0),
  min_people integer not null default 1 check (min_people > 0),
  max_people integer not null default 1 check (max_people >= min_people),
  included text[] not null default '{}',
  excluded text[] not null default '{}',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.guide_verification_documents (
  id uuid primary key default gen_random_uuid(),
  guide_id uuid not null references public.guide_profiles(id) on delete cascade,
  document_type text not null
    check (document_type in ('national_id', 'passport', 'driving_license', 'other')),
  storage_path text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  notes text,
  uploaded_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id) on delete set null
);

create table if not exists public.guide_availability (
  id uuid primary key default gen_random_uuid(),
  guide_id uuid not null references public.guide_profiles(id) on delete cascade,
  date date not null,
  status text not null default 'available' check (status in ('available', 'unavailable')),
  note text,
  created_at timestamptz not null default now(),
  unique (guide_id, date)
);

create table if not exists public.guide_bookings (
  id uuid primary key default gen_random_uuid(),
  traveler_id uuid not null references auth.users(id) on delete cascade,
  guide_id uuid not null references public.guide_profiles(id) on delete restrict,
  service_id uuid references public.guide_services(id) on delete set null,
  destination_slug text references public.destinations(slug) on delete set null,
  trip_id uuid references public.trips(id) on delete set null,
  start_date date not null,
  end_date date not null,
  start_time time,
  travellers integer not null default 1 check (travellers > 0),
  agreed_price_bdt integer not null check (agreed_price_bdt >= 0),
  conditions text,
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'rejected', 'confirmed', 'completed', 'cancelled')),
  guide_response text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date >= start_date)
);

alter table public.guide_bookings
  add column if not exists trip_id uuid references public.trips(id) on delete set null;
alter table public.guide_bookings
  add column if not exists traveler_name text;
alter table public.guide_bookings
  add column if not exists traveler_phone text;
alter table public.guide_bookings
  add column if not exists service_title text;

update public.guide_bookings b
set traveler_name = p.full_name
from public.profiles p
where p.id = b.traveler_id
  and b.traveler_name is null
  and nullif(trim(p.full_name), '') is not null;

update public.guide_bookings b
set traveler_phone = p.phone
from public.profiles p
where p.id = b.traveler_id
  and b.traveler_phone is null
  and nullif(trim(p.phone), '') is not null;

update public.guide_bookings b
set service_title = s.title
from public.guide_services s
where s.id = b.service_id
  and b.service_title is null;

alter table public.guide_bookings drop constraint if exists guide_bookings_no_overlap;
alter table public.guide_bookings
  add constraint guide_bookings_no_overlap
  exclude using gist (
    guide_id with =,
    daterange(start_date, end_date, '[]') with &&
  ) where (status in ('accepted', 'confirmed'));

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.guide_bookings(id) on delete cascade,
  guide_id uuid not null references public.guide_profiles(id) on delete cascade,
  traveler_id uuid not null references auth.users(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text,
  reviewer_name text,
  status text not null default 'published' check (status in ('published', 'hidden', 'removed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.reviews
  add column if not exists reviewer_name text;

update public.reviews r
set reviewer_name = p.full_name
from public.profiles p
where p.id = r.traveler_id
  and r.reviewer_name is null
  and nullif(trim(p.full_name), '') is not null;

alter table public.budget_items
  add column if not exists guide_booking_id uuid
    references public.guide_bookings(id) on delete set null;

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('booking_request', 'booking_update', 'verification', 'system')),
  title text not null,
  body text,
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  target_type text not null check (target_type in ('user', 'guide', 'booking', 'review', 'listing')),
  target_id text not null,
  reason text not null,
  details text,
  status text not null default 'open' check (status in ('open', 'reviewing', 'resolved', 'dismissed')),
  resolution_notes text,
  resolved_by uuid references auth.users(id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references auth.users(id) on delete set null,
  action text not null,
  resource_type text not null,
  resource_id text,
  before_value jsonb,
  after_value jsonb,
  created_at timestamptz not null default now()
);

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

-- ---------------------------------------------------------------------------
-- Storage buckets and policies
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'guide-photos',
    'guide-photos',
    true,
    5242880,
    array['image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'guide-documents',
    'guide-documents',
    false,
    5242880,
    array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
  )
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Guide photos are public" on storage.objects;
create policy "Guide photos are public"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'guide-photos');

drop policy if exists "Guides upload own photos" on storage.objects;
create policy "Guides upload own photos"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'guide-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Guides update own photos" on storage.objects;
create policy "Guides update own photos"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'guide-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'guide-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Guides delete own photos" on storage.objects;
create policy "Guides delete own photos"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'guide-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Admins manage guide photos" on storage.objects;
create policy "Admins manage guide photos"
  on storage.objects for all to authenticated
  using (bucket_id = 'guide-photos' and public.is_admin())
  with check (bucket_id = 'guide-photos' and public.is_admin());

drop policy if exists "Guides read own documents" on storage.objects;
create policy "Guides read own documents"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'guide-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Guides upload own documents" on storage.objects;
create policy "Guides upload own documents"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'guide-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Admins read guide documents" on storage.objects;
create policy "Admins read guide documents"
  on storage.objects for select to authenticated
  using (bucket_id = 'guide-documents' and public.is_admin());

drop policy if exists "Admins manage guide documents" on storage.objects;
create policy "Admins manage guide documents"
  on storage.objects for all to authenticated
  using (bucket_id = 'guide-documents' and public.is_admin())
  with check (bucket_id = 'guide-documents' and public.is_admin());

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

-- ---------------------------------------------------------------------------
-- Existing data consistency
-- ---------------------------------------------------------------------------
update public.destinations
set image_url = replace(image_url, '.jpg', '.webp')
where image_url like '%.jpg';

update public.destinations
set image_url = '/images/coxs-bazar-2026.webp',
    image_alt = 'A quiet rocky shoreline with waves rolling in near Cox''s Bazar'
where slug = 'coxs-bazar';

update public.destinations
set image_url = '/images/sylhet-2026.webp',
    image_alt = 'Clear water, smooth stones, and green hills at Bichnakandi in Sylhet'
where slug = 'sylhet';

update public.destinations
set image_url = '/images/sajek-valley-2026.webp',
    image_alt = 'Thatched hillside huts overlooking a sea of clouds in Sajek Valley'
where slug = 'sajek-valley';

update public.destinations
set image_url = '/images/kuakata-2026.webp',
    image_alt = 'A traveller watching the sunset from a rocky beach at Kuakata'
where slug = 'kuakata';

insert into public.destinations
  (slug, name, category, description, location, image_url, image_alt, best_time, starting_from, per_person_per_night, transport_from_dhaka, highlights, featured)
values
  (
    'sundarbans',
    'Sundarbans',
    'Wildlife',
    'Cruise mangrove creeks and look for wildlife in the world''s largest mangrove forest.',
    'Sundarbans, Khulna',
    '/images/sundarbans-2026.webp',
    'Traditional wooden boats resting in a quiet mangrove creek in the Sundarbans',
    'November – February',
    4500,
    2200,
    1500,
    array['Mangrove creeks', 'Wildlife spotting', 'Karamjal', 'Boat safaris'],
    true
  )
on conflict (slug) do update set
  name = excluded.name,
  category = excluded.category,
  description = excluded.description,
  location = excluded.location,
  image_url = excluded.image_url,
  image_alt = excluded.image_alt,
  best_time = excluded.best_time,
  starting_from = excluded.starting_from,
  per_person_per_night = excluded.per_person_per_night,
  transport_from_dhaka = excluded.transport_from_dhaka,
  highlights = excluded.highlights,
  featured = excluded.featured;

alter table public.budget_items drop constraint if exists budget_items_category_check;
alter table public.budget_items
  add constraint budget_items_category_check
  check (category in ('transport', 'accommodation', 'food', 'activities', 'shopping', 'other', 'guide'));

commit;
