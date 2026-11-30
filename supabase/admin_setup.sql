-- TripMate Bangladesh — one-time administrator bootstrap
-- Run this in Supabase SQL Editor AFTER:
--   1. supabase/setup.sql
--   2. supabase/guides_admin.sql
--   3. creating the admin auth user in Supabase Dashboard > Authentication > Users
--
-- The admin user must be created in the Dashboard. This file never stores a password.

do $$
declare
  admin_email text := 'tanbin47.mcpsc@gmail.com';
  admin_uid uuid;
begin
  select id
  into admin_uid
  from auth.users
  where lower(email) = lower(admin_email)
  limit 1;

  if admin_uid is null then
    raise exception
      'No auth user found for %. Create the user in Authentication > Users first.',
      admin_email;
  end if;

  insert into public.profiles (id, full_name, role, account_status)
  values (admin_uid, 'TripMate Admin', 'admin', 'active')
  on conflict (id) do update
    set role = 'admin',
        account_status = 'active',
        updated_at = now();

  insert into public.user_roles (user_id, role)
  values (admin_uid, 'admin')
  on conflict (user_id, role) do nothing;

  insert into public.user_roles (user_id, role)
  values (admin_uid, 'traveler')
  on conflict (user_id, role) do nothing;

  raise notice 'Admin role assigned to % (%)', admin_email, admin_uid;
end;
$$;

select u.email, r.role, p.account_status
from auth.users u
left join public.user_roles r on r.user_id = u.id
left join public.profiles p on p.id = u.id
where lower(u.email) = lower('tanbin47.mcpsc@gmail.com');
