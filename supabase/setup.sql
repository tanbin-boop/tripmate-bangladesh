-- ORDER WARNING: always run supabase/guides_admin.sql AFTER this file, and re-run
-- it if this file is ever re-run alone. This file defines is_admin() against the
-- legacy profiles.role column; guides_admin.sql replaces it with the user_roles-based
-- definition. Re-running only this file silently downgrades admin authorization
-- (audit finding F1; see PRODUCTION_READINESS_REPORT.md).

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  bio text,
  avatar_url text,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.destinations (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  category text not null,
  description text,
  location text,
  image_url text,
  image_alt text,
  best_time text,
  starting_from integer,
  per_person_per_night integer,
  transport_from_dhaka integer,
  highlights text[] not null default '{}',
  featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  destination_id uuid references public.destinations(id) on delete set null,
  origin text,
  start_date date,
  end_date date,
  travellers integer not null default 1 check (travellers > 0),
  budget numeric(12, 2) check (budget is null or budget >= 0),
  status text not null default 'draft' check (status in ('draft', 'planned', 'completed', 'cancelled')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.itinerary_items (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  day_number integer not null default 1 check (day_number > 0),
  start_time time,
  title text not null,
  location text,
  notes text,
  cost numeric(12, 2) check (cost is null or cost >= 0),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.budget_items (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  category text not null check (category in ('transport', 'accommodation', 'food', 'activities', 'shopping', 'other')),
  label text,
  amount numeric(12, 2) not null default 0 check (amount >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.saved_destinations (
  user_id uuid not null references auth.users(id) on delete cascade,
  destination_id uuid not null references public.destinations(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, destination_id)
);

create index if not exists destinations_featured_idx on public.destinations (featured);
create index if not exists trips_user_id_idx on public.trips (user_id);
create index if not exists trips_destination_id_idx on public.trips (destination_id);
create index if not exists itinerary_items_trip_id_idx on public.itinerary_items (trip_id);
create index if not exists budget_items_trip_id_idx on public.budget_items (trip_id);
create index if not exists saved_destinations_user_id_idx on public.saved_destinations (user_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists destinations_set_updated_at on public.destinations;
create trigger destinations_set_updated_at
  before update on public.destinations
  for each row execute function public.set_updated_at();

drop trigger if exists trips_set_updated_at on public.trips;
create trigger trips_set_updated_at
  before update on public.trips
  for each row execute function public.set_updated_at();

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
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

alter table public.profiles enable row level security;
alter table public.destinations enable row level security;
alter table public.trips enable row level security;
alter table public.itinerary_items enable row level security;
alter table public.budget_items enable row level security;
alter table public.saved_destinations enable row level security;

drop policy if exists "Profiles are viewable by owner or admin" on public.profiles;
create policy "Profiles are viewable by owner or admin"
  on public.profiles for select to authenticated
  using (auth.uid() = id or public.is_admin());

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert to authenticated
  with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "Destinations are public" on public.destinations;
create policy "Destinations are public"
  on public.destinations for select to anon, authenticated
  using (true);

drop policy if exists "Admins manage destinations" on public.destinations;
create policy "Admins manage destinations"
  on public.destinations for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Users manage own trips" on public.trips;
create policy "Users manage own trips"
  on public.trips for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Admins view all trips" on public.trips;
create policy "Admins view all trips"
  on public.trips for select to authenticated
  using (public.is_admin());

drop policy if exists "Users manage own itinerary items" on public.itinerary_items;
create policy "Users manage own itinerary items"
  on public.itinerary_items for all to authenticated
  using (exists (
    select 1 from public.trips t
    where t.id = trip_id and t.user_id = auth.uid()
  ))
  with check (exists (
    select 1 from public.trips t
    where t.id = trip_id and t.user_id = auth.uid()
  ));

drop policy if exists "Admins view all itinerary items" on public.itinerary_items;
create policy "Admins view all itinerary items"
  on public.itinerary_items for select to authenticated
  using (public.is_admin());

drop policy if exists "Users manage own budget items" on public.budget_items;
create policy "Users manage own budget items"
  on public.budget_items for all to authenticated
  using (exists (
    select 1 from public.trips t
    where t.id = trip_id and t.user_id = auth.uid()
  ))
  with check (exists (
    select 1 from public.trips t
    where t.id = trip_id and t.user_id = auth.uid()
  ));

drop policy if exists "Admins view all budget items" on public.budget_items;
create policy "Admins view all budget items"
  on public.budget_items for select to authenticated
  using (public.is_admin());

drop policy if exists "Users manage own saved destinations" on public.saved_destinations;
create policy "Users manage own saved destinations"
  on public.saved_destinations for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Admins view all saved destinations" on public.saved_destinations;
create policy "Admins view all saved destinations"
  on public.saved_destinations for select to authenticated
  using (public.is_admin());

grant usage on schema public to anon, authenticated;
grant select on public.destinations to anon, authenticated;
grant insert, update, delete on public.destinations to authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.trips to authenticated;
grant select, insert, update, delete on public.itinerary_items to authenticated;
grant select, insert, update, delete on public.budget_items to authenticated;
grant select, insert, update, delete on public.saved_destinations to authenticated;
grant execute on function public.is_admin() to authenticated;

insert into public.destinations
  (slug, name, category, description, location, image_url, image_alt, best_time, starting_from, per_person_per_night, transport_from_dhaka, highlights, featured)
values
  (
    'coxs-bazar',
    'Cox''s Bazar',
    'Beach',
    'Relax along the world''s longest natural sea beach.',
    'Cox’s Bazar, Chattogram',
    '/images/coxs-bazar-2026.webp',
    'A quiet rocky shoreline with waves rolling in near Cox''s Bazar',
    'November – March',
    3500,
    1800,
    1600,
    array['Long beach sunsets', 'Himchari waterfall', 'Inani beach', 'Seafood shacks'],
    true
  ),
  (
    'sylhet',
    'Sylhet',
    'Nature',
    'Explore tea gardens, waterfalls, and green landscapes.',
    'Sylhet, Sylhet Division',
    '/images/sylhet-2026.webp',
    'Clear water, smooth stones, and green hills at Bichnakandi in Sylhet',
    'October – March',
    2800,
    1500,
    900,
    array['Malnichora tea estate', 'Ratargul swamp forest', 'Bisnakandi', 'Tea garden walks'],
    true
  ),
  (
    'sajek-valley',
    'Sajek Valley',
    'Mountains',
    'Experience the clouds and mountain scenery.',
    'Sajek Valley, Rangamati',
    '/images/sajek-valley-2026.webp',
    'Thatched hillside huts overlooking a sea of clouds in Sajek Valley',
    'June – September · November – February',
    3800,
    2000,
    1400,
    array['Konglak Hill', 'Cloudy mornings', 'Sunset viewpoints', 'Indigenous villages'],
    true
  ),
  (
    'bandarban',
    'Bandarban',
    'Adventure',
    'Discover hills, waterfalls, and indigenous culture.',
    'Bandarban Hill District',
    '/images/bandarban.webp',
    'Layered blue-green hills stretching to the horizon in Nilgiri, Bandarban',
    'November – March',
    3600,
    1900,
    1500,
    array['Nilgiri hills', 'Boga Lake', 'Chimbuk Road', 'Marma culture'],
    true
  ),
  (
    'saint-martin',
    'Saint Martin',
    'Island',
    'Experience island life and blue waters.',
    'Saint Martin’s Island, Teknaf',
    '/images/saint-martin.webp',
    'Traditional wooden boats floating on clear blue water near Saint Martin Island',
    'November – March',
    4200,
    2400,
    1900,
    array['Coral island beaches', 'Boat rides', 'Fresh coconuts', 'Sunset at the jetty'],
    true
  ),
  (
    'kuakata',
    'Kuakata',
    'Beach',
    'Enjoy the beauty of sunrise and sunset over the sea.',
    'Kuakata, Patuakhali',
    '/images/kuakata-2026.webp',
    'A traveller watching the sunset from a rocky beach at Kuakata',
    'November – February',
    2900,
    1400,
    1200,
    array['Sunrise and sunset views', 'Kuakata sea beach', 'Fatrar Chor', 'Local fish curries'],
    true
  ),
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
  ),
  (
    'tanguar-haor',
    'Tanguar Haor',
    'Wetlands',
    'Drift through quiet wetlands and island villages.',
    'Tanguar Haor, Sunamganj',
    '/images/tanguar.webp',
    'A traditional houseboat crossing calm water at Tanguar Haor, Bangladesh',
    'June – September · November – February',
    3200,
    1700,
    1100,
    array['Houseboat stays', 'Watchtower sunsets', 'Migratory birds', 'Haor village life'],
    false
  ),
  (
    'old-dhaka',
    'Old Dhaka',
    'Heritage',
    'Follow rickshaw bells, old lanes, and legendary food.',
    'Old Dhaka, Dhaka',
    '/images/old-dhaka.webp',
    'A row of colourful cycle rickshaws parked on a street in Old Dhaka',
    'November – February',
    1500,
    1100,
    300,
    array['Ahsan Manzil', 'Buriganga riverfront', 'Bakarkhani & biryani', 'Heritage lanes'],
    false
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
