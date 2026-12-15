-- Split from supabase/guides_admin.sql (canonical, unchanged).
-- Section: Profiles, roles and account status
-- Run files in numeric order, or paste the canonical file instead.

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

