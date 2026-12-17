// TripMate local staging harness — runs the real supabase/*.sql files on an
// embedded local Postgres (auth/storage schemas stubbed; see docs/STAGING.md).
// Usage (from a scratch dir): npm i embedded-postgres pg && node harness.mjs
// If a previous run crashed, kill leftovers first: pkill -f tripmate-staging-data
// TripMate pre-launch staging harness — LOCAL embedded Postgres only.
// Stubs Supabase's auth/storage schemas; runs the real repo SQL files.
import EmbeddedPostgres from 'embedded-postgres'
import pg from 'pg'
import fs from 'node:fs'

import { fileURLToPath } from 'node:url'
import path from 'node:path'
import os from 'node:os'
// Repo root = two levels up from docs/staging/
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const read = (f) => fs.readFileSync(`${REPO}/supabase/${f}`, 'utf8')
let pass = 0, fail = 0
const ok = (cond, name, extra = '') => {
  if (cond) { pass++; console.log('PASS', name) }
  else { fail++; console.log('FAIL', name, extra ? ':: ' + extra : '') }
}
const section = (s) => console.log(`\n=== ${s} ===`)

const server = new EmbeddedPostgres({
  databaseDir: path.join(os.tmpdir(), 'tripmate-staging-data'),
  user: 'postgres', password: 'pw', port: 55432, persistent: false,
})
await server.initialise()
await server.start()
const root = new pg.Client({ host: '127.0.0.1', port: 55432, user: 'postgres', password: 'pw', database: 'postgres' })
await root.connect()
const q = (sql, params) => root.query(sql, params)
const apply = async (file) => { await root.query(read(file)) }

// ---------- Supabase schema stubs ----------
await root.query(`
create role anon; create role authenticated; create role service_role; create role authenticator;
create schema auth; create schema storage;
create table auth.users (
  id uuid primary key default gen_random_uuid(),
  email text, raw_user_meta_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create or replace function auth.uid() returns uuid language sql stable as
$$ select nullif(current_setting('test.uid', true), '')::uuid $$;
grant execute on function auth.uid() to public;
create table storage.buckets (
  id text primary key, name text not null, public boolean not null default false,
  file_size_limit bigint, allowed_mime_types text[]
);
create table storage.objects (
  id uuid primary key default gen_random_uuid(), bucket_id text not null,
  name text not null, owner uuid, created_at timestamptz not null default now()
);
create or replace function storage.foldername(name text) returns text[]
language sql immutable as $$ select string_to_array(name, '/') $$;
grant usage on schema auth, storage to anon, authenticated, service_role;
alter table storage.objects enable row level security;
grant all on storage.objects to authenticated;
grant select on storage.buckets to anon, authenticated;
`)

const ext = await q("select name from pg_available_extensions where name in ('btree_gist','pgcrypto')")
ok(ext.rows.length === 2, 'extensions btree_gist + pgcrypto available', ext.rows.map(r => r.name).join(','))

const setUid = async (uid) => { await q('set role authenticated'); await q('select set_config(\'test.uid\', $1, false)', [uid ?? '']) }
const asRole = async (role) => { await q(`set role ${role}`) }
const asPostgres = async () => { await q('reset role') }
const isAdminDef = async () => (await q("select pg_get_functiondef('public.is_admin()'::regprocedure)")).rows[0].pg_get_functiondef

async function expectErr(sqlFn, substr, name) {
  try { await sqlFn(); ok(false, name, 'expected error containing "' + substr + '", got success') }
  catch (e) { ok(e.message.includes(substr), name, 'err=' + e.message.split('\n')[0]) }
}

// ---------- PHASE 1a: fresh install ----------
section('Phase 1a — fresh install (setup -> guides_admin -> admin_setup -> assistant)')
await apply('setup.sql')
await apply('guides_admin.sql')
const adminIns = await q(
  `insert into auth.users (email, raw_user_meta_data) values ('tanbin47.mcpsc@gmail.com', '{"full_name":"Admin"}'::jsonb) returning id`)
const ADMIN = adminIns.rows[0].id
await apply('admin_setup.sql')
await apply('assistant.sql')

let def = await isAdminDef()
ok(def.includes('user_roles'), 'fresh install: is_admin() reads user_roles')
const rlscount = await q(`select count(*)::int c from pg_class where relnamespace='public'::regnamespace and relrowsecurity`)
ok(rlscount.rows[0].c === 18, 'fresh install: RLS enabled on 18 tables', 'got ' + rlscount.rows[0].c)
const constr = await q(`select 1 from pg_constraint where conname='guide_bookings_no_overlap'`)
ok(constr.rows.length === 1, 'fresh install: GiST no-overlap constraint exists')
const buckets = await q(`select id, public from storage.buckets order by id`)
ok(buckets.rows.find(b => b.id === 'guide-documents')?.public === false && buckets.rows.find(b => b.id === 'guide-photos')?.public === true,
  'fresh install: guide-documents private, guide-photos public')
const rpcs = await q(`select count(*)::int c from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='public' and p.proname in ('create_guide_booking','respond_to_guide_booking','cancel_guide_booking','submit_guide_review','save_guide_profile','admin_review_guide','consume_assistant_quota','sync_guide_booking_budget')`)
ok(rpcs.rows[0].c === 8, 'fresh install: 8 core RPCs exist', 'got ' + rpcs.rows[0].c)

// signup trigger from guides_admin version
const su = await q(`insert into auth.users (email, raw_user_meta_data) values ('signer@test.local','{"full_name":"Signer"}'::jsonb) returning id`)
const SIGNER = su.rows[0].id
const prof = await q(`select count(*)::int c from public.profiles where id=$1`, [SIGNER])
const role = await q(`select count(*)::int c from public.user_roles where user_id=$1 and role='traveler'`, [SIGNER])
ok(prof.rows[0].c === 1 && role.rows[0].c === 1, 'fresh install: signup trigger creates profile + traveler role')

// admin functional
await asRole('authenticated'); await setUid(ADMIN)
let ia = await q(`select public.is_admin() v`)
ok(ia.rows[0].v === true, 'fresh install: is_admin()=true for user_roles admin')
await asPostgres()

// ---------- PHASE 1b: F1 downgrade + recovery ----------
section('Phase 1b — F1: re-running setup.sql downgrades is_admin(); re-running guides_admin.sql restores it')
await apply('setup.sql')
def = await isAdminDef()
ok(def.includes('public.profiles') && def.includes("role = 'admin'"), 'F1 reproduced: setup.sql redefines is_admin() to legacy profiles.role')
const u2 = await q(`insert into auth.users (email) values ('admin2@test.local') returning id`)
const ADMIN2 = u2.rows[0].id
await q(`insert into public.user_roles (user_id, role) values ($1,'admin') on conflict do nothing`, [ADMIN2])
await asRole('authenticated'); await setUid(ADMIN2)
ia = await q(`select public.is_admin() v`)
ok(ia.rows[0].v === false, 'F1 impact: user_roles-only admin loses admin after setup.sql re-run (expected false)')
await asPostgres()
await apply('guides_admin.sql')
def = await isAdminDef()
await asRole('authenticated'); await setUid(ADMIN2)
ia = await q(`select public.is_admin() v`)
ok(def.includes('user_roles') && ia.rows[0].v === true, 'F1 mitigation: re-running guides_admin.sql restores is_admin()')
await asPostgres()

// idempotency: whole sequence again
try {
  await apply('setup.sql'); await apply('guides_admin.sql'); await apply('admin_setup.sql'); await apply('assistant.sql')
  ok(true, 'idempotency: full sequence re-runs cleanly')
} catch (e) { ok(false, 'idempotency: full sequence re-runs cleanly', e.message.split('\n')[0]) }
def = await isAdminDef()
ok(def.includes('user_roles'), 'idempotency: is_admin() still user_roles-based at end of sequence')

// ---------- PHASE 3: SQL-layer workflow on local staging ----------
section('Phase 3 — booking lifecycle (local PG staging, RLS enforced via SET ROLE + auth.uid() stub)')
const mkUser = async (email, name) => (await q(
  `insert into auth.users (email, raw_user_meta_data) values ($1, jsonb_build_object('full_name',$2::text)) returning id`, [email, name])).rows[0].id
const T = await mkUser('traveler@test.local', 'Test Traveller')
const G = await mkUser('guide@test.local', 'Guide Person')
const T2 = await mkUser('traveler2@test.local', 'Second Traveller')

// guide self-join role (policy path) + apply
await asRole('authenticated'); await setUid(G)
await q(`insert into public.user_roles (user_id, role) values ($1,'guide')`, [G])
const guideId = (await q(`select public.save_guide_profile(
  p_display_name:='Test Guide', p_full_name:='Guide Person', p_phone:='01700000000',
  p_bio:='Local guide', p_base_location:='Bandarban', p_languages:=array['Bengali','English'],
  p_specialties:=array['Hills'], p_years_experience:=3, p_qualifications:='',
  p_profile_photo_url:='', p_cover_photo_url:='', p_service_areas:=array['bandarban'])`)).rows[0].save_guide_profile
ok(!!guideId, 'guide application: save_guide_profile returns guide id')

// service create as guide (RLS own-row)
const svc = (await q(`insert into public.guide_services (guide_id,title,pricing_type,price_bdt,min_people,max_people)
  values ($1,'Bandarban Day Trip','per_person',2000,1,10) returning id`, [guideId])).rows[0].id
ok(!!svc, 'guide service created under RLS')

// approval as admin
await setUid(ADMIN)
await q(`select public.admin_review_guide($1,'approved','ok')`, [guideId])
const gst = (await q(`select verification_status from public.guide_profiles where id=$1`, [guideId])).rows[0]
ok(gst.verification_status === 'approved', 'admin approval sets verification_status=approved')

// trip as traveller (destination uuid via root read)
await asPostgres()
const destId = (await q(`select id from public.destinations where slug='bandarban'`)).rows[0].id
await asRole('authenticated'); await setUid(T)
const tripId = (await q(`insert into public.trips (user_id,title,destination_id,status) values ($1,'Bandarban Trip',$2,'planned') returning id`, [T, destId])).rows[0].id
ok(!!tripId, 'traveller trip created under RLS')

// booking request; server-side price = 2000 x 3
const bk = (await q(`select public.create_guide_booking(
  p_guide_id:=$1, p_service_id:=$2, p_start_date:='2030-01-10', p_end_date:='2030-01-12',
  p_start_time:=null, p_travellers:=3, p_trip_id:=$3, p_destination_slug:='bandarban', p_conditions:='test')`,
  [guideId, svc, tripId])).rows[0].create_guide_booking
const bkRow = (await q(`select status, agreed_price_bdt from public.guide_bookings where id=$1`, [bk])).rows[0]
ok(bkRow.status === 'pending' && bkRow.agreed_price_bdt === 6000, 'booking created pending, price server-computed 2000x3=6000', JSON.stringify(bkRow))

// invalid: traveller tries to accept own booking
await expectErr(() => q(`select public.respond_to_guide_booking($1,'accepted','x')`, [bk]),
  'You cannot update this booking.', 'invalid: traveller cannot accept booking')
// invalid: review before completion
await expectErr(() => q(`select public.submit_guide_review($1,5,'early')`, [bk]),
  'completed', 'invalid: review before completion blocked')

// guide accepts -> budget line appears
await setUid(G)
await q(`select public.respond_to_guide_booking($1,'accepted','see you')`, [bk])
await asPostgres()
let line = (await q(`select amount from public.budget_items where guide_booking_id=$1`, [bk])).rows[0]
let tbudget = (await q(`select budget from public.trips where id=$1`, [tripId])).rows[0].budget
ok(Number(line?.amount) === 6000 && Number(tbudget) === 6000, 'acceptance syncs guide budget line + trip total', `line=${line?.amount} total=${tbudget}`)

// invalid: accept again
await expectErr(() => q(`select public.respond_to_guide_booking($1,'accepted','again')`, [bk]),
  'Only pending requests can be accepted.', 'invalid: double-accept blocked')

// overlap: traveller2 requests overlapping dates -> create rejected (already booked)
await setUid(T2)
await expectErr(() => q(`select public.create_guide_booking(
  p_guide_id:=$1, p_service_id:=$2, p_start_date:='2030-01-11', p_end_date:='2030-01-13',
  p_start_time:=null, p_travellers:=1, p_trip_id:=null, p_destination_slug:=null, p_conditions:='')`,
  [guideId, svc]), 'already booked', 'overlap: create over accepted dates blocked')

// GiST layer: two pendings via root, accept both -> second must violate exclusion
await asPostgres()
const mkPending = async (trav, s, e) => (await q(
  `insert into public.guide_bookings (traveler_id,guide_id,service_id,start_date,end_date,travellers,agreed_price_bdt,status)
   values ($1,$2,$3,$4,$5,1,2000,'pending') returning id`, [trav, guideId, svc, s, e])).rows[0].id
const bA = await mkPending(T, '2030-02-01', '2030-02-03')
const bB = await mkPending(T2, '2030-02-02', '2030-02-04')
await asRole('authenticated'); await setUid(G)
await q(`select public.respond_to_guide_booking($1,'accepted','')`, [bA])
await expectErr(() => q(`select public.respond_to_guide_booking($1,'accepted','')`, [bB]),
  'already booked', 'overlap: second acceptance blocked (GiST exclusion)')

// completion + review + double review + cancel-completed
await q(`select public.respond_to_guide_booking($1,'completed','')`, [bk])
await setUid(T)
await q(`select public.submit_guide_review($1,5,'Great guide')`, [bk])
const rev = (await q(`select rating, reviewer_name from public.reviews where booking_id=$1`, [bk])).rows[0]
ok(rev?.rating === 5, 'review submitted after completion', JSON.stringify(rev))
await expectErr(() => q(`select public.submit_guide_review($1,4,'again')`, [bk]),
  'already reviewed', 'invalid: second review blocked')
await expectErr(() => q(`select public.cancel_guide_booking($1)`, [bk]),
  'no longer be cancelled', 'invalid: cancelling completed booking blocked')

// cancellation scenario: accepted linked booking cancelled by traveller; budget line removed
await setUid(T)
const bk3 = (await q(`select public.create_guide_booking(
  p_guide_id:=$1, p_service_id:=$2, p_start_date:='2030-03-01', p_end_date:='2030-03-02',
  p_start_time:=null, p_travellers:=2, p_trip_id:=$3, p_destination_slug:='bandarban', p_conditions:='')`,
  [guideId, svc, tripId])).rows[0].create_guide_booking
await setUid(G); await q(`select public.respond_to_guide_booking($1,'accepted','')`, [bk3])
await asPostgres()
line = (await q(`select amount from public.budget_items where guide_booking_id=$1`, [bk3])).rows[0]
ok(Number(line?.amount) === 4000, 'second accepted booking adds own budget line (2000x2)')
await setUid(T); await q(`select public.cancel_guide_booking($1)`, [bk3])
await asPostgres()
const gone = await q(`select count(*)::int c from public.budget_items where guide_booking_id=$1`, [bk3])
const st3 = (await q(`select status from public.guide_bookings where id=$1`, [bk3])).rows[0].status
ok(gone.rows[0].c === 0 && st3 === 'cancelled', 'traveller cancellation removes budget line, status cancelled')

// AI quota at SQL layer: 20 true, 21st false
await setUid(T)
let quotaOk = true
for (let i = 0; i < 20; i++) {
  const r = (await q(`select public.consume_assistant_quota() v`)).rows[0].v
  if (r !== true) quotaOk = false
}
const q21 = (await q(`select public.consume_assistant_quota() v`)).rows[0].v
ok(quotaOk && q21 === false, 'AI quota: 20 allowed, 21st denied (SQL layer)')

// storage RLS (documents bucket)
await setUid(G)
await q(`insert into storage.objects (bucket_id, name, owner) values ('guide-documents', $1, $2)`, [`${G}/nid.pdf`, G])
ok(true, 'storage: guide uploads document to own folder')
await setUid(T)
await expectErr(() => q(`insert into storage.objects (bucket_id, name, owner) values ('guide-documents', $1, $2)`, [`${G}/evil.pdf`, T]),
  'row-level security', 'storage: traveller cannot write into guide folder')

// anon role: public read ok, private denied
await asPostgres(); await asRole('anon')
const anonDest = await q(`select slug from public.destinations limit 1`)
ok(anonDest.rows.length === 1, 'anon: destinations publicly readable')
await expectErr(() => q(`select id from public.trips limit 1`), 'permission denied', 'anon: trips denied')
await asPostgres()

// ---------- PHASE 4: restore into second database ----------
section('Phase 4 — restore test (fresh replay + data copy into new database)')
const TABLES = ['profiles','user_roles','guide_profiles','guide_service_areas','guide_services','guide_verification_documents','guide_availability','trips','itinerary_items','budget_items','saved_destinations','guide_bookings','reviews','notifications','reports','admin_audit_logs','assistant_usage']
const counts1 = {}
for (const t of TABLES) counts1[t] = (await q(`select count(*)::int c from public.${t}`)).rows[0].c
const users1 = (await q(`select * from auth.users`)).rows
const destMap1 = Object.fromEntries((await q(`select id, slug from public.destinations`)).rows.map(r => [r.id, r.slug]))

await q(`create database restore_test`)
const db2 = new pg.Client({ host: '127.0.0.1', port: 55432, user: 'postgres', password: 'pw', database: 'restore_test' })
await db2.connect()
const q2 = (sql, p) => db2.query(sql, p)
await q2(`
do $$ begin create role anon; exception when duplicate_object then null; end $$;
do $$ begin create role authenticated; exception when duplicate_object then null; end $$;
do $$ begin create role service_role; exception when duplicate_object then null; end $$;
do $$ begin create role authenticator; exception when duplicate_object then null; end $$;
create schema auth; create schema storage;
create table auth.users (id uuid primary key default gen_random_uuid(), email text,
  raw_user_meta_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create or replace function auth.uid() returns uuid language sql stable as
$$ select nullif(current_setting('test.uid', true), '')::uuid $$;
grant execute on function auth.uid() to public;
create table storage.buckets (id text primary key, name text not null, public boolean not null default false,
  file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text not null,
  name text not null, owner uuid, created_at timestamptz not null default now());
create or replace function storage.foldername(name text) returns text[] language sql immutable as
$$ select string_to_array(name, '/') $$;
grant usage on schema auth, storage to anon, authenticated, service_role;
alter table storage.objects enable row level security;
grant all on storage.objects to authenticated;
grant select on storage.buckets to anon, authenticated;
`)
await q2(read('setup.sql')); await q2(read('guides_admin.sql')); await q2(read('assistant.sql'))
const destMap2 = Object.fromEntries((await q2(`select id, slug from public.destinations`)).rows.map(r => [r.id, r.slug]))

// copy auth users (trigger will create profile+traveler role in db2)
for (const u of users1) {
  await q2(`insert into auth.users (id,email,raw_user_meta_data,created_at,updated_at) values ($1,$2,$3,$4,$5)
    on conflict (id) do nothing`, [u.id, u.email, u.raw_user_meta_data, u.created_at, u.updated_at])
}
const copyTable = async (t, remap = null) => {
  const rows = (await q(`select * from public.${t}`)).rows
  for (const row of rows) {
    const r = remap ? remap({ ...row }) : row
    const cols = Object.keys(r)
    const vals = cols.map(c => r[c])
    const placeholders = cols.map((_, i) => `$${i + 1}`).join(',')
    await q2(`insert into public.${t} (${cols.join(',')}) values (${placeholders}) on conflict do nothing`, vals)
  }
}
await copyTable('profiles')
await copyTable('user_roles')
await copyTable('guide_profiles')
await copyTable('guide_service_areas')
await copyTable('guide_services')
await copyTable('guide_verification_documents')
await copyTable('guide_availability')
await copyTable('trips', (r) => { r.destination_id = r.destination_id ? destMap2[destMap1[r.destination_id]] : null; return r })
await copyTable('itinerary_items')
await copyTable('guide_bookings')
await copyTable('budget_items')
await copyTable('saved_destinations', (r) => { r.destination_id = destMap2[destMap1[r.destination_id]]; return r })
await copyTable('reviews')
await copyTable('notifications')
await copyTable('reports')
await copyTable('admin_audit_logs')
await copyTable('assistant_usage')

let restoreOk = true
const restoreDetail = []
for (const t of TABLES) {
  const c2 = (await q2(`select count(*)::int c from public.${t}`)).rows[0].c
  if (c2 !== counts1[t]) { restoreOk = false; restoreDetail.push(`${t}:${counts1[t]}->${c2}`) }
}
ok(restoreOk, 'restore: all table row counts match source', restoreDetail.join(' '))
const def2 = (await q2(`select pg_get_functiondef('public.is_admin()'::regprocedure) v`)).rows[0].v
ok(def2.includes('user_roles'), 'restore: is_admin() intact in restored database')
const rev2 = (await q2(`select rating from public.reviews where booking_id=$1`, [bk])).rows[0]
ok(rev2?.rating === 5, 'restore: review row survived with rating 5')


// ---------- PHASE 1 (prices): schema, fixtures, RLS ----------
section('Phase 1 (prices) — price_records schema, sample fixtures, RLS')
await asPostgres()
try {
  await root.query(read('prices.sql'))
  ok(true, 'prices: migration applies cleanly')
} catch (e) { ok(false, 'prices: migration applies cleanly', e.message.split('\n')[0]) }
const prRls = await q(`select relrowsecurity from pg_class where relname='price_records'`)
ok(prRls.rows[0]?.relrowsecurity === true, 'prices: RLS enabled on price_records')
const fixtures = await q(`select count(*)::int c from public.price_records where source_type='fixture'`)
ok(fixtures.rows[0].c === 45, 'prices: 45 sample fixtures seeded (9 destinations x 5 categories)', 'got ' + fixtures.rows[0].c)
const fixtureLabels = await q(`select count(*)::int c from public.price_records where source_type='fixture' and verification_status='sample'`)
ok(fixtureLabels.rows[0].c === 45, 'prices: every fixture labelled sample')

await q(`insert into public.price_records (category,title,amount_bdt,unit,source_type,source_name,verification_status,submitted_by)
  values ('transport','Pending community test',100,'per_person','community','test','pending',$1)`, [T])
await q(`insert into public.price_records (category,title,amount_bdt,unit,source_type,source_name,verification_status,last_verified_at)
  values ('transport','Verified test fare',500,'per_person','admin_verified','test','verified',now())`)
await asRole('anon')
const anonCount = (await q(`select count(*)::int c from public.price_records`)).rows[0].c
ok(anonCount === 46, 'prices RLS: anon sees fixtures + verified only (pending hidden)', 'got ' + anonCount)
await asPostgres()

await expectErr(() => q(`insert into public.price_records (category,title,amount_bdt,unit,source_type,verification_status)
  values ('spaceship','bad',1,'per_person','fixture','sample')`), 'check', 'prices: invalid category rejected')
await expectErr(() => q(`insert into public.price_records (category,title,amount_bdt,unit,source_type,verification_status)
  values ('transport','bad',-5,'per_person','fixture','sample')`), 'check', 'prices: negative amount rejected')

await setUid(T)
const pendingOk = await q(`insert into public.price_records (category,title,amount_bdt,unit,source_type,verification_status,submitted_by)
  values ('food','User submitted lunch tip',300,'per_person_day','community','pending',$1) returning id`, [T])
ok(!!pendingOk.rows[0].id, 'prices RLS: traveller can submit pending community price')
await expectErr(() => q(`insert into public.price_records (category,title,amount_bdt,unit,source_type,verification_status,submitted_by)
  values ('transport','Forged official',1,'per_person','official','verified',$1)`, [T]),
  'row-level security', 'prices RLS: traveller cannot forge verified/official price')
const upd = await q(`update public.price_records set amount_bdt=1 where source_type='fixture'`)
ok(upd.rowCount === 0, 'prices RLS: traveller cannot edit existing prices', 'rowCount=' + upd.rowCount)

await setUid(ADMIN)
const admUpd = await q(`update public.price_records set title=title || ' (checked)' where source_type='fixture' and destination_slug='bandarban' and category='transport'`)
ok(admUpd.rowCount === 1, 'prices RLS: admin can edit prices')
await asPostgres()

try {
  await root.query(read('prices.sql'))
  const fixtures2 = await q(`select count(*)::int c from public.price_records where source_type='fixture'`)
  ok(fixtures2.rows[0].c === 45, 'prices: migration idempotent (no duplicate fixtures)', 'got ' + fixtures2.rows[0].c)
} catch (e) { ok(false, 'prices: migration idempotent', e.message.split('\n')[0]) }

console.log(`\nRESULT: ${pass} passed, ${fail} failed`)
await db2.end()
await root.end()
await server.stop()
process.exit(fail ? 1 : 0)
