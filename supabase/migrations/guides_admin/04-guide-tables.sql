-- Split from supabase/guides_admin.sql (canonical, unchanged).
-- Section: Guide tables
-- Run files in numeric order, or paste the canonical file instead.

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

