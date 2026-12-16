-- TripMate Phase 19 — AI assistant daily quota.
-- Run once in Supabase → SQL Editor (idempotent). Then set Cloudflare Worker
-- secrets: GROQ_API_KEY, SUPABASE_URL, SUPABASE_ANON_KEY (optional GROQ_MODEL).

create table if not exists public.assistant_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  usage_date date not null default ((now() at time zone 'utc')::date),
  request_count integer not null default 0 check (request_count >= 0),
  primary key (user_id, usage_date)
);

alter table public.assistant_usage enable row level security;

revoke all on public.assistant_usage from anon, authenticated;

create or replace function public.consume_assistant_quota()
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  daily_limit constant integer := 20;
  next_count integer;
begin
  if auth.uid() is null then
    return false;
  end if;

  insert into public.assistant_usage (user_id, usage_date, request_count)
  values (auth.uid(), (now() at time zone 'utc')::date, 1)
  on conflict (user_id, usage_date) do update
    set request_count = public.assistant_usage.request_count + 1
    where public.assistant_usage.request_count < daily_limit
  returning request_count into next_count;

  return next_count is not null;
end;
$$;

revoke all on function public.consume_assistant_quota() from public, anon;
grant execute on function public.consume_assistant_quota() to authenticated;
