-- TripMate Phase 1 — structured price database (real-price system).
-- Run once in Supabase → SQL Editor AFTER setup.sql + guides_admin.sql (idempotent).
-- Sample fixtures seeded here are labelled source_type='fixture' / status='sample'
-- and must never be presented as verified real-world prices.

create table if not exists public.price_records (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in (
    'transport', 'accommodation', 'food', 'local_transport',
    'attractions', 'activities', 'guide_service', 'other')),
  subcategory text,
  origin text,
  destination_slug text references public.destinations(slug) on delete set null,
  provider_name text,
  title text not null,
  amount_bdt integer not null check (amount_bdt >= 0),
  unit text not null check (unit in (
    'per_person', 'per_person_round_trip', 'per_room_night',
    'per_person_night', 'per_person_day', 'per_trip', 'per_group')),
  people_covered integer not null default 1 check (people_covered > 0),
  typical_hours numeric,
  comfort_level integer check (comfort_level is null or comfort_level between 1 and 5),
  source_type text not null check (source_type in (
    'fixture', 'admin_verified', 'official', 'provider_quote', 'community', 'historical')),
  source_name text,
  source_ref text,
  verification_status text not null default 'pending' check (verification_status in (
    'sample', 'pending', 'verified', 'rejected', 'outdated')),
  submitted_by uuid references auth.users(id) on delete set null,
  verified_by uuid references auth.users(id) on delete set null,
  last_verified_at timestamptz,
  expires_at date,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists price_records_destination_category_idx
  on public.price_records (destination_slug, category, is_active);
create index if not exists price_records_route_category_idx
  on public.price_records (origin, destination_slug, category, is_active);

drop trigger if exists price_records_set_updated_at on public.price_records;
create trigger price_records_set_updated_at
  before update on public.price_records
  for each row execute function public.set_updated_at();

alter table public.price_records enable row level security;

drop policy if exists "Public can view usable prices" on public.price_records;
create policy "Public can view usable prices"
  on public.price_records for select to anon, authenticated
  using (is_active and verification_status in ('verified', 'sample', 'outdated'));

drop policy if exists "Users view own submissions" on public.price_records;
create policy "Users view own submissions"
  on public.price_records for select to authenticated
  using (submitted_by = auth.uid());

drop policy if exists "Admins manage prices" on public.price_records;
create policy "Admins manage prices"
  on public.price_records for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Users may only submit new prices for review: forced pending/community,
-- never self-verified, never overwriting existing rows (no update/delete policy).
drop policy if exists "Users submit pending prices" on public.price_records;
create policy "Users submit pending prices"
  on public.price_records for insert to authenticated
  with check (
    submitted_by = auth.uid()
    and verification_status = 'pending'
    and source_type = 'community'
    and verified_by is null
    and last_verified_at is null
  );

grant select on public.price_records to anon, authenticated;
grant insert, update, delete on public.price_records to authenticated;

-- ---------------------------------------------------------------------------
-- Sample fixtures derived from destinations' existing base prices.
-- Derived with the same ratios the legacy estimators use, but ALWAYS labelled
-- fixture/sample. They are placeholders until admins enter verified prices.
-- ---------------------------------------------------------------------------
insert into public.price_records
  (category, subcategory, origin, destination_slug, title, amount_bdt, unit,
   people_covered, source_type, source_name, verification_status)
select
  'transport', null, 'Dhaka', d.slug,
  'Sample transport base fare — Dhaka → ' || d.name,
  d.transport_from_dhaka, 'per_person', 1,
  'fixture', 'Derived from destination base fare (sample seed)', 'sample'
from public.destinations d
where d.transport_from_dhaka is not null and d.transport_from_dhaka > 0
  and not exists (
    select 1 from public.price_records p
    where p.destination_slug = d.slug and p.category = 'transport' and p.source_type = 'fixture'
  );

insert into public.price_records
  (category, subcategory, origin, destination_slug, title, amount_bdt, unit,
   people_covered, source_type, source_name, verification_status)
select
  'accommodation', null, null, d.slug,
  'Sample per-person night rate — ' || d.name,
  d.per_person_per_night, 'per_person_night', 1,
  'fixture', 'Derived from destination base fare (sample seed)', 'sample'
from public.destinations d
where d.per_person_per_night is not null and d.per_person_per_night > 0
  and not exists (
    select 1 from public.price_records p
    where p.destination_slug = d.slug and p.category = 'accommodation' and p.source_type = 'fixture'
  );

insert into public.price_records
  (category, subcategory, origin, destination_slug, title, amount_bdt, unit,
   people_covered, source_type, source_name, verification_status)
select
  'food', null, null, d.slug,
  'Sample daily food estimate — ' || d.name,
  round(d.per_person_per_night * 0.35)::integer, 'per_person_day', 1,
  'fixture', 'Derived from destination base fare (sample seed)', 'sample'
from public.destinations d
where d.per_person_per_night is not null and d.per_person_per_night > 0
  and not exists (
    select 1 from public.price_records p
    where p.destination_slug = d.slug and p.category = 'food' and p.source_type = 'fixture'
  );

insert into public.price_records
  (category, subcategory, origin, destination_slug, title, amount_bdt, unit,
   people_covered, source_type, source_name, verification_status)
select
  'local_transport', null, null, d.slug,
  'Sample local transport estimate — ' || d.name,
  round(d.starting_from * 0.12)::integer, 'per_person_day', 1,
  'fixture', 'Derived from destination base fare (sample seed)', 'sample'
from public.destinations d
where d.starting_from is not null and d.starting_from > 0
  and not exists (
    select 1 from public.price_records p
    where p.destination_slug = d.slug and p.category = 'local_transport' and p.source_type = 'fixture'
  );

insert into public.price_records
  (category, subcategory, origin, destination_slug, title, amount_bdt, unit,
   people_covered, source_type, source_name, verification_status)
select
  'activities', null, null, d.slug,
  'Sample activities estimate — ' || d.name,
  round(d.starting_from * 0.18)::integer, 'per_person', 1,
  'fixture', 'Derived from destination base fare (sample seed)', 'sample'
from public.destinations d
where d.starting_from is not null and d.starting_from > 0
  and not exists (
    select 1 from public.price_records p
    where p.destination_slug = d.slug and p.category = 'activities' and p.source_type = 'fixture'
  );
