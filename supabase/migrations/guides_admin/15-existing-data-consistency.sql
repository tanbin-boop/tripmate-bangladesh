-- Split from supabase/guides_admin.sql (canonical, unchanged).
-- Section: Existing data consistency
-- Run files in numeric order, or paste the canonical file instead.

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
