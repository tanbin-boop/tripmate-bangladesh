# TripMate Bangladesh — Production Readiness Audit

**Date:** 2026-12-17
**Scope:** Production-readiness audit of the existing implementation. No new features were added and no pages were redesigned. No production data was modified: all live checks were read-only HTTP probes. Account-dependent flows (registration, booking, AI success path) were **not** executed against the live project because creating accounts modifies production data; those items are classified **Not tested** with code-level evidence and exact manual steps instead.

**Classifications used:** ✅ Verified working · ⚠️ Working with limitations · ❌ Failed · 🔍 Not tested (live execution pending authorization/owner accounts)

---

## Executive summary

| Area | Verdict |
|---|---|
| Build, lint, unit tests | ✅ 109/109 tests pass, lint clean, build succeeds |
| Cloudflare deployment, SPA fallback, security headers | ✅ Verified live |
| Assistant API routing + auth gate | ✅ Verified live (401/405/503-path behavior) |
| Supabase public reads + RLS denial for anon | ✅ Verified live via REST probes |
| SQL schema, RLS policies, storage privacy, booking RPC price integrity | ✅ Verified by inspection (policies + guards present and correct) |
| Auth flows (register/login/reset/session/roles) | 🔍 Code-verified; live execution not run (needs test accounts) |
| Two-account booking workflow (12 steps) | 🔍 Code/SQL-verified end to end; live execution not run |
| AI success path + daily quota (live) | 🔍 Unit-tested with mocks; live success needs a real session |
| Password-reset email delivery | ⚠️ Built-in Supabase mailer (rate-limited); dashboard redirect allowlist unverifiable from repo |
| Backup / restore | ⚠️ Procedures documented below; not executed (no dashboard/CLI credentials in this audit) |
| Bengali copy | ⚠️ Unproofread by a native speaker (list ready: `docs/BENGALI_PROOFREAD.md`) |
| Analytics | ⚠️ Built but intentionally OFF (owner decision 2026-12-15) |

**No code defects were found that required fixes during this audit.** All three quality gates (`npm test`, `npm run lint`, `npm run build`) pass as-is.

---

## 1. Environment verification

| Item | Evidence | Verdict |
|---|---|---|
| Frontend env vars | `.env.example` declares `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_SITE_URL`, `VITE_UMAMI_WEBSITE_ID`, `VITE_UMAMI_SCRIPT_URL`. Local `.env.local` defines the two Supabase vars (values not printed). `.env.local` is git-ignored and untracked. | ✅ |
| Production bundle wiring | Live JS chunks inspected: the app chunk contains the real project ref matching `wrangler.jsonc` `SUPABASE_URL`; no `placeholder.supabase.co` is active (the word "placeholder" in the entry chunk is the unused fallback literal). | ✅ |
| Supabase client | `src/lib/supabase.ts` uses anon/publishable key only, with `persistSession`, `autoRefreshToken`, `detectSessionInUrl`. No `service_role` key anywhere in `src/` or `worker/`. | ✅ |
| Cloudflare bindings | `wrangler.jsonc`: Worker `main: worker/index.ts`, static assets from `./dist`, SPA fallback (`not_found_handling: single-page-application`), `run_worker_first: ["/api/*"]`, `SUPABASE_URL` var present. | ✅ |
| Groq integration | Worker defaults to `openai/gpt-oss-120b`, trims key/model, maps 429→friendly error, non-2xx→502. Missing any of `GROQ_API_KEY`/`SUPABASE_URL`/`SUPABASE_ANON_KEY` → 503 "not set up yet". Live probe with a bad token returned 401 "session expired", proving the Worker reached Supabase auth — i.e. Worker secrets are configured in production. | ✅ (routing/auth), 🔍 (live success path) |
| Supabase project config file | No `supabase/config.toml` in repo; Auth settings (redirect URLs, email confirmation, SMTP) live in the dashboard and cannot be verified from the repo. DEVELOPMENT_STATUS.md §11 lists the required dashboard steps. | ⚠️ |

## 2. Authentication testing

Code-level evidence (live account execution 🔍 — see note in header):

| Check | Evidence | Verdict |
|---|---|---|
| Traveller registration/login | `AuthForm` + `AuthProvider.signIn/signUp`; `handle_new_user()` trigger creates `profiles` row + `traveler` role on signup (`guides_admin.sql:137`). | 🔍 |
| Guide registration/login | `RoleLoginPage` rejects accounts without the required role (signs out on role-fetch error / missing role, `AuthProvider.tsx:151-164`); `hasPortalAccess` allows admin→guide portal, guide→admin denied (`src/lib/roles.ts:23`). | 🔍 |
| Password reset | `requestPasswordReset` → `resetPasswordForEmail` with `redirectTo: ${VITE_SITE_URL || origin}/reset-password`; `/forgot-password`, `/reset-password` pages exist. **Caveats:** uses Supabase built-in mailer (rate-limited; free tier often delivers only to project-team addresses) and the redirect URL must be allowlisted in the dashboard — unverifiable from repo. | ⚠️ / 🔍 |
| Session persistence | `persistSession: true`, `autoRefreshToken: true`, `getSession()` + `onAuthStateChange` listener. | 🔍 (code ✅) |
| Logout | `supabase.auth.signOut()` clears session + roles state. | 🔍 (code ✅) |
| Protected routes | `ProtectedRoute` (traveller pages) and `RequireRole` (portals) redirect with return-path state; RLS is the server backstop. | 🔍 (code ✅) |
| Role-based authorization | Roles read from `user_roles`; RLS policies scope rows by `auth.uid()`/role; column-protection triggers block self-escalation of `profiles.role`/`account_status` and guide verification/visibility fields. | 🔍 (code ✅) |

**Manual steps to close 🔍 items (owner, ~15 min):** register a traveller → confirm dashboard loads, survives reload, logout works → log in as guide-role account at `/guide/login` → try traveller credentials at `/admin/login` (must be denied) → request password reset and follow the email link.

## 3. Complete two-account booking test

Every step was traced through the client code and the SQL RPCs (the only write path for bookings). Live execution: 🔍 (requires creating accounts — production data change).

| # | Step | Code/SQL evidence | Live |
|---|---|---|---|
| 1 | Guide registration | Sign-up creates `traveler` role; applying inserts `guide` role via "Users can join guide role" policy (role locked to `'guide'`, active accounts only) | 🔍 |
| 2 | Guide application submission | `save_guide_profile()` RPC (security definer, active-user check, validates name); photos to public `guide-photos` bucket under own `{uid}/` folder; documents to private `guide-documents` | 🔍 |
| 3 | Admin verification & approval | `admin_review_guide()` requires `is_admin()`, locks row `FOR UPDATE`, sets status/notes, approves documents, ensures `guide` role, notifies guide, writes audit log | 🔍 |
| 4 | Guide service creation | RLS "Guides manage own services" (`owns_guide`); pricing types + min/max people validated (`guideServices.ts`, unit-tested) | 🔍 |
| 5 | Traveller trip creation | `trips` owner-scoped RLS; planner save flow writes trip + itinerary + budget items | 🔍 |
| 6 | Guide selection | Public directory/profile only expose approved, active, non-hidden, active-account guides (`is_public_guide` + RLS + `guide_directory` view — verified live: anon REST read returned 200) | ✅ (read path) |
| 7 | Booking request submission | `create_guide_booking()`: signed-in + active + public guide + not own profile + valid future dates + active service + group limits + own-trip check + availability + overlap + duplicate-pending checks; **price computed server-side** from the service row (`per_person` × travellers, else flat) | 🔍 |
| 8 | Guide acceptance | `respond_to_guide_booking('accepted')`: owner-or-admin only, pending-only, availability re-check, GiST exclusion catches races → friendly error | 🔍 |
| 9 | Booking confirmation | `accepted` is the confirmed state. A separate `confirmed` status exists in types/UI/constraints but **no code path sets it** — dormant, handled identically to `accepted` everywhere | ⚠️ |
| 10 | Tour completion | Guide marks `completed` (accepted/confirmed only); traveller notified; budget sync keeps the guide line | 🔍 |
| 11 | Traveller review | `submit_guide_review()`: owner-only, completed-only, rating 1–5, one review per booking (unique `booking_id`), name snapshot, guide notified | 🔍 |
| 12 | Cancellation scenarios | Traveller cancels pending/accepted/confirmed; guide cancels accepted/confirmed; both remove the trip budget line via `sync_guide_booking_budget` and notify the other party | 🔍 |

**Invalid transitions (all guarded in SQL, each raises a specific exception):** accepting a non-pending booking, declining a non-pending booking, completing/cancelling before acceptance, cancelling a completed/rejected/cancelled booking, reviewing before completion, reviewing twice, rating outside 1–5, booking own profile, booking an unapproved/hidden guide, travellers outside service min/max, past start dates, end before start, unavailable dates in range. Client validation mirrors these (`validateBookingRequest` returns structured codes; page maps them to localized messages).

**Overlapping bookings:** pending requests may overlap (by design); acceptance is protected three ways — availability table check, application-level overlap query, and the `guide_bookings_no_overlap` GiST exclusion constraint on accepted/confirmed ranges.

**Manual steps to close 🔍 items (owner):** run the 4-step checklist in `DEVELOPMENT_STATUS.md` §11 with two accounts (traveller + approved guide), including: accept → verify `Guide: …` line on trip details → complete → review once (second review must fail) → cancel a second accepted booking (budget line must disappear) → confirm pending requests never touch the trip budget.

## 4. Security audit

| Check | Finding | Verdict |
|---|---|---|
| RLS enabled | All 18 tables enable RLS (`setup.sql:142-147`, `guides_admin.sql:546-557`, `assistant.sql:12`). | ✅ |
| Owner scoping | Trips/itinerary/budget/saved/bookings/notifications/reports are `auth.uid()`-scoped (child tables via parent-trip exists-checks). Destinations + approved-guide data are intentionally public; itinerary/budget admin-read policies exist. | ✅ |
| Live anon denial | REST probes with the anon key: `trips` → 401 permission denied; `assistant_usage` → 401 permission denied; `destinations` → 200 (public by design); `guide_directory` → 200 (public view). | ✅ Verified live |
| Private storage | `guide-documents` bucket `public=false`; read = owner `{uid}/` folder or admin; upload = owner folder only. `guide-photos` is public-read (profile photos by design), writes restricted to own folder/admin. Bucket limits: 5 MB, image/PDF mime allowlist. | ✅ |
| Admin permissions | `is_admin()` = `user_roles` role `admin` (redefined in `guides_admin.sql:61`). No public admin signup; admin bootstrap is dashboard-user + `admin_setup.sql`. "Admins manage non-admin roles" cannot grant `admin`. Column-protection triggers stop non-admins editing `role`, `account_status`, verification status/notes, visibility. | ✅ |
| Guide self-join | Any active signed-in user may insert **only** the `guide` role for themselves (enables the apply flow). Public visibility still requires admin approval. Accepted design, not an escalation path (cannot self-grant `admin`). | ⚠️ by design |
| Booking RPC security | All write RPCs are `security definer` with `set search_path = public`, explicit `auth.uid()` checks, `FOR UPDATE` row locks, and ownership checks. `sync_guide_booking_budget` is revoked from `public` and only callable internally. | ✅ |
| Price integrity | `agreed_price_bdt` is computed inside `create_guide_booking()` from the `guide_services` row — the client cannot set it. Client `bookingTotal` is display-only. | ✅ |
| Quota function | `consume_assistant_quota()` security definer, `auth.uid()` required, atomic upsert with `request_count < 20` guard; table revoked from anon/authenticated, RLS on. | ✅ |
| Secret scan | Tracked files scanned for `service_role`/`sb_secret_`/`sk-…` patterns: only the literal words "service_role" in docs (2 hits), zero key-shaped strings. `.env.local` untracked. Groq key exists only as a Worker secret. | ✅ |
| Security headers (live) | `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy` present; long-cache immutable for `/assets/*` and `/images/*`. | ✅ Verified live |

**Unauthorized-access attempts performed (read-only, no accounts created):** anon REST reads on `trips` and `assistant_usage` correctly denied; assistant API with no token → 401, with invalid token → 401. Traveller-vs-guide cross-access (e.g. traveller calling `respond_to_guide_booking`) is blocked in SQL by `owns_guide`/`is_admin` checks but was **not** executed live — 🔍 (steps in §3 manual list cover it).

### Finding F1 — SQL run-order footgun (documented, not fixed)
`setup.sql` defines `is_admin()` against the legacy `profiles.role` column; `guides_admin.sql` redefines it against `user_roles`. Re-running `setup.sql` **after** `guides_admin.sql` would silently downgrade every admin check to the legacy column (and `handle_new_user` would lose the `traveler` role insert). Safe order: `setup.sql` → `guides_admin.sql` → `admin_setup.sql` → `assistant.sql`. Not fixed in code because making `setup.sql` reference `user_roles` would break fresh installs where the table doesn't exist yet. **Recommendation:** treat `guides_admin.sql` as the final word on `is_admin()`; if in doubt, re-run it last.

## 5. AI verification

| Check | Evidence | Verdict |
|---|---|---|
| Worker routing | `POST /api/assistant` reaches `handleAssistant`; other paths 404 JSON; `run_worker_first: ["/api/*"]` in `wrangler.jsonc`. | ✅ Verified live |
| Method/body guards | GET → 405; oversized body → 413 (header + actual length); malformed JSON → 400; missing destination → 400. Unit-tested. | ✅ (unit) |
| Session verification | Worker calls Supabase `GET /auth/v1/user` with the caller's bearer token. Live probe with invalid token → 401 "Your session expired" (a missing-config deployment would return 503 instead, so secrets are present). | ✅ Verified live (negative path) |
| Daily quota | `consume_assistant_quota()` enforces 20/day atomically in Postgres; unit test covers quota-spent → 429 (`assistant-worker.test.ts:142`). Live quota exhaustion needs a real account spamming 21 requests — 🔍. | 🔍 |
| Groq call | Default model `openai/gpt-oss-120b`; 429→"busy" 429; other failures→502; empty/invalid model output→502; response sanitized by `parseAssistantPlan` (unit-tested incl. malformed JSON, caps, truncation). Live success path needs a real session — 🔍 (owner previously confirmed working in the browser; not re-run in this audit). | 🔍 |
| Privacy | Only destination, dates, travellers, budget, existing activity titles are sent (`TripDetails` → `buildAssistantMessages`). | ✅ |

## 6. Deployment verification (all live, read-only)

| Check | Result |
|---|---|
| `GET /` | 200 `text/html` |
| SPA fallback (`/some-random-deep-link`, `/guides`, `/admin/login`) | 200 `text/html` for all |
| `/robots.txt`, `/sitemap.xml`, `/manifest.webmanifest`, `/sw.js` | 200 with correct content types |
| `GET /api/assistant` | 405 |
| `POST /api/assistant` no token | 401 `{"error":"Sign in to use the assistant."}` |
| `POST /api/assistant` invalid token | 401 `{"error":"Your session expired. Sign in again."}` |
| Security headers on `/` | Present (see §4) |
| Production JS env wiring | Real Supabase project ref in bundle; placeholder only as dead fallback literal |
| CI | `.github/workflows/ci.yml` runs lint + test + build on push/PR |
| Keepalive | `.github/workflows/keepalive.yml` daily REST ping exists; requires GitHub secrets `SUPABASE_URL`/`SUPABASE_ANON_KEY` — presence unverifiable from repo ⚠️ |

## 7. Database and storage protection — backup & restore procedures

Not executed in this audit (no Supabase dashboard/CLI credentials available here). Documented procedures for the owner:

**Backup (Supabase Free):**
1. Dashboard → Project Settings → Database → **Backups**: Free tier provides point-in-time recovery limited to 1 day (daily backups on paid tiers). Confirm the schedule is enabled.
2. Manual snapshot anytime: Dashboard → SQL Editor is *not* a backup tool — use **Database → Export** (CSV per table) or `pg_dump` with the project connection string (Settings → Database → Connection string): `pg_dump "<uri>" > tripmate-backup.sql`. Store the file outside the repo.
3. Storage objects (guide photos/documents) are **not** in a SQL dump: list/export the `guide-photos` and `guide-documents` buckets from Storage → … menu → Download, or via the S3-compatible endpoint.

**Restore:**
1. SQL data: run the dump in SQL Editor, or `psql "<uri>" < tripmate-backup.sql` (drops/recreates — take a fresh backup first). Schema-only source of truth remains `supabase/setup.sql` + `guides_admin.sql` + `assistant.sql` (§4/F1 order matters).
2. Storage: re-upload bucket contents preserving `{uid}/…` paths so RLS folder policies keep matching.
3. Verify: `npm test` + load the site, sign in, open dashboard, a guide profile, and `/admin` as admin.

**Private-file access:** verified by policy inspection (§4) — documents bucket is non-public; only owner/admin signed-URL or authenticated reads succeed. Restoration of files was not tested 🔍.

## 8. Testing — quality gates run 2026-12-17

| Command | Result |
|---|---|
| `npm test` | ✅ 22 files, **109/109 tests pass** |
| `npm run lint` | ✅ clean (oxlint) |
| `npm run build` | ✅ succeeds (TypeScript + Vite) |

Coverage highlights: budget math, booking validation/total/status, assistant parsing + worker handler (auth/quota/error mapping), i18n coverage (every EN key except `nav.login` has BN), calendar, roles, auth errors, guide services, reports, reviews, trips, analytics gating, theme. **No fixes were needed.**

## 9. Findings and limitations register

| ID | Severity | Finding | Status |
|---|---|---|---|
| F1 | Medium (ops) | SQL run-order: re-running `setup.sql` after `guides_admin.sql` downgrades `is_admin()` to the legacy `profiles.role` check. | Documented (§4); safe order recorded; no code change (unsafe to "fix" in setup.sql) |
| F2 | Medium (launch) | Password-reset delivery relies on Supabase built-in mailer (rate-limited, free tier often team-only recipients) and a dashboard redirect allowlist that cannot be verified from the repo. | ⚠️ Configure custom SMTP + allowlist before public launch |
| F3 | Low (by design) | Email confirmation disabled — anyone can register with any address. Fine for demo; revisit at launch. | ⚠️ Owner decision (DEVELOPMENT_STATUS §6.2) |
| F4 | Low | Supabase free project pauses after 7 days idle; keepalive workflow needs GitHub secrets (unverifiable from repo). | ⚠️ Confirm secrets set / add UptimeRobot |
| F5 | Info | `confirmed` booking status is dormant (no producer); treated identically to `accepted` in all UI/SQL. One approved guide already exists in production (`guide_directory` returned a row). | ⚠️ Harmless; remove or wire up later |
| F6 | Info | Guide role is self-joinable by any active user (by design for applications); visibility is approval-gated; no admin escalation. | ⚠️ Accepted |
| F7 | Info | Analytics code ships but is OFF (no `VITE_UMAMI_WEBSITE_ID`). PWA shell only (no push). Search is Postgres `ilike` (fine at 9 listings). | ⚠️ Launch-time switches |
| F8 | Info | Bengali copy not yet native-proofread (`docs/BENGALI_PROOFREAD.md`, 789 lines, ready). Guide/admin portals remain English by design. | ⚠️ Pending human review |
| F9 | Info | Account-dependent flows (auth live, booking happy path, quota exhaustion, Groq success) could not be executed without creating production accounts. | 🔍 Owner manual checklist in §2/§3 |

No ❌ Failed items. Nothing was classified "Verified working" on code existence alone — live probes (§5/§6), test runs (§8), and SQL inspection (§4) are the evidence cited per row.

---

*End of audit. No production data was modified and no features were changed during this audit.*

---

# Addendum — Final Pre-Launch Verification (2026-12-17)

**Method:** a local staging Postgres (embedded PostgreSQL 19, `docs/staging/harness.mjs`) with minimal stubs for Supabase's `auth`/`storage` schemas ran the **real repo SQL files** (`setup.sql`, `guides_admin.sql`, `admin_setup.sql`, `assistant.sql`) and executed 37 assertions against genuine RLS/RPC/constraint behavior. Production databases were not touched. Cloud-staging provisioning (new Supabase/Cloudflare/Groq accounts) is an owner step — the full runbook is now in `docs/STAGING.md`. This addendum uses five classifications: **Production verified** · **Staging verified (local)** · **Verified by code inspection** · **Not tested** · **Requires manual configuration**.

## Phase 1 — Migration safety (F1): ✅ Staging verified (local), finding confirmed

| Test | Result |
|---|---|
| Fresh install (setup → guides_admin → admin user → admin_setup → assistant) | ✅ `is_admin()` reads `user_roles`; RLS on all 18 tables; GiST constraint present; buckets correct (`guide-documents` private); 8 core RPCs exist; signup trigger creates profile + `traveler` role |
| F1 reproduction (re-run `setup.sql` alone) | ✅ Reproduced: `is_admin()` silently reverts to legacy `profiles.role`; a `user_roles`-only admin then evaluates **false** |
| Mitigation (re-run `guides_admin.sql`) | ✅ `is_admin()` restored to `user_roles`, admin evaluates true again |
| Idempotency (full sequence twice) | ✅ Whole sequence re-runs cleanly; final `is_admin()` is the `user_roles` version |

**Verdict:** the intended authorization logic is retained **iff** the documented order is followed, with `guides_admin.sql` last among schema files. One genuine fix applied during this phase: a 5-line ORDER WARNING comment at the top of `supabase/setup.sql` (comment only, zero behavior change; harness re-run 37/37 after the edit). The deeper fix (removing the legacy definition from `setup.sql`) remains unsafe — `user_roles` may not exist on a fresh install — so the process guardrail stands.

## Phase 2 — Staging test environment: ⚠️ Pack prepared, cloud provisioning = manual

Created in-repo (no secrets, no production data):
- `docs/STAGING.md` — complete runbook (Supabase project, SQL order with F1 warning, Auth URL/redirect settings, Cloudflare Worker staging, separate Groq key, Phase 3 checklist, teardown).
- `.env.staging.example` — frontend env template (placeholders only).
- `wrangler.staging.jsonc` — staging Worker template (`SUPABASE_URL` placeholder to fill; secrets stay in dashboard).
- `docs/staging/harness.mjs` — the local staging harness from Phase 1/3/4 (verified runnable from the repo: 37/37).

**Requires manual configuration (owner):** create the staging Supabase project, staging Worker, and staging Groq key per the runbook. An agent cannot create these accounts or hold the keys.

## Phase 3 — Live workflow testing: ✅ Staging verified at SQL layer · 🔍 HTTP/UI layer not tested

Executed against the local staging Postgres with real RLS (non-owner role + `auth.uid()` stub), exercising the actual RPCs the app calls:

| Workflow item | Local staging result |
|---|---|
| Guide self-join role + `save_guide_profile` application | ✅ |
| Guide service creation (RLS own-row) | ✅ |
| Admin approval (`admin_review_guide`) → publicly listed status | ✅ |
| Traveller trip creation (RLS) | ✅ |
| Booking request — price server-computed (2000 × 3 = 6000 BDT, client cannot influence) | ✅ |
| Guide acceptance → trip budget gains `Guide: …` line + total recalculates | ✅ |
| Traveller attempting to accept own booking | ✅ Blocked (`You cannot update this booking`) |
| Review before completion | ✅ Blocked |
| Double-accept | ✅ Blocked (`Only pending requests…`) |
| Overlap: create over accepted dates | ✅ Blocked (`already booked`) |
| Overlap: second acceptance of overlapping pending | ✅ Blocked (GiST exclusion) |
| Completion → review once (5★) → second review blocked | ✅ |
| Cancelling a completed booking | ✅ Blocked |
| Accepted booking cancelled by traveller → budget line removed, status `cancelled` | ✅ |
| AI quota function: 20 allowed, 21st denied | ✅ (SQL layer) |
| Storage: guide writes own documents folder; traveller writing into guide folder denied | ✅ (after enabling RLS on the stub `storage.objects`, matching Supabase's default) |
| Anon role: destinations readable, trips denied | ✅ |

**Not tested (blocked on cloud staging):** real GoTrue registration/login/session, password-reset email delivery, React UI flows, Groq live success response, Worker↔Supabase↔Groq end-to-end. The 12-step owner checklist is in `docs/STAGING.md` (Phase 3 checklist) — it mirrors exactly the assertions already proven at SQL layer, so cloud-staging execution is a confirmation pass, not exploration.

## Phase 4 — Backup and restoration: ✅ Staging verified (local) · ⚠️ Cloud restore = manual

Fresh-database restore executed locally: replayed all migrations into a second database, copied all 17 application tables' rows (destination FKs remapped by slug; `auth.users` copied so trigger-created rows reconciled), then compared counts per table — **every count matched**, restored `is_admin()` intact, review row survived intact. This proves the documented restore path (schema from repo SQL + data copy). Cloud point-in-time restore and storage-object restore remain owner-manual (dashboard features; procedure in the original report §7) — **Requires manual configuration** to confirm the backup schedule is enabled and to rehearse once in staging.

## Phase 5 — Launch configuration review

| Item | State | Action |
|---|---|---|
| Supabase redirect allowlist | Code sends resets to `${VITE_SITE_URL \|\| origin}/reset-password`; signup sets no `emailRedirectTo` (dashboard Site URL governs confirmation links) | **Requires manual configuration:** set Site URL to the live Worker URL and allowlist `<site>/reset-password` (values listed in `docs/STAGING.md`; unverifiable from repo) |
| Email confirmation | Code already handles both states: `needsConfirmation: !data.session` shows the "check your email" notice; an `email not confirmed` auth-error mapping exists and is unit-tested | No code change needed; flipping the dashboard toggle is safe. Recommended ON before public launch |
| SMTP | Password reset uses Supabase built-in mailer (rate-limited; free tier often team-only recipients) | **Requires manual configuration:** free Resend/SendGrid/Brevo SMTP in dashboard before launch (Phase 2 runbook covers staging first) |
| Worker secrets | Production verified present (live 401-vs-503 probes); staging needs its own set | **Requires manual configuration** for staging (runbook) |
| Production env vars | Bundle verified wired to the real project (prior audit) | ✅ |
| Dormant `confirmed` status | Reachable nowhere: no RPC or UI sets it; SQL only consumes it (checks, GiST predicate, overlap queries); frontend carries it in the status type, label map, admin filter, counts, and cancel-button conditions | **Recommendation (no change made):** remove `confirmed` from the **frontend** (type union, label, admin filter option, accepted+confirmed counting) in a tiny follow-up commit — zero behavior change since it's unreachable, and it kills a perpetually-empty admin filter. **Keep** the DB check-constraint/GiST values (removing them needs a migration for no functional gain). Implement only on approval |

## Final classification summary

| Area | Production verified | Staging verified (local) | Code inspection | Not tested | Manual config |
|---|---|---|---|---|---|
| Hosting / SPA / headers / manifest / SW | ✅ | | | | |
| Assistant API routing + auth gate (negative paths) | ✅ | | | | |
| Public reads / anon denial (REST) | ✅ | ✅ | | | |
| Migrations fresh install + upgrade + idempotency (F1) | | ✅ | | | |
| SQL lifecycle: book→accept→complete→review→cancel, invalid transitions, overlaps, quota, storage RLS | | ✅ | | | |
| Auth UI flows, email delivery, Groq live success, Worker end-to-end | | | ✅ (prior: code) | 🔍 needs cloud staging | |
| Redirect allowlist, email confirmation toggle, SMTP, backup schedule | | | | | ⚠️ dashboard |

## Remaining launch blockers (owner actions, in order)

1. **Cloud staging provisioning** per `docs/STAGING.md` (Supabase project + Worker + Groq key), then run its 12-step Phase 3 checklist (~30 min) to convert the 🔍 rows to staging-verified.
2. **Supabase dashboard:** set Site URL + allowlist `<site>/reset-password`; enable email confirmation (code-ready); configure free SMTP (Resend/SendGrid/Brevo) so password resets reach real users.
3. **Confirm backup schedule** is enabled (dashboard) and rehearse one cloud restore in staging.
4. **Bengali proofread** — hand `docs/BENGALI_PROOFREAD.md` to a native speaker (still pending).
5. **Optional tiny cleanup:** remove dormant `confirmed` from frontend (recommendation above; needs your go-ahead). Analytics stays off until launch by design.

**No production data was modified in this phase; the only code change is the `setup.sql` warning comment. No booking behavior was changed.**

---

# Budget System Audit (2026-12-17)

Full report: **`BUDGET_SYSTEM_AUDIT.md`**. Summary of classifications against the original concept:

| Concept feature | Classification |
|---|---|
| Standard trip budget estimation | ✅ Fully implemented and tested |
| Fixed-budget planning | ⚠️ Partially implemented (homepage widget provably within budget; planner page compares + tips, no auto-fit) |
| Student-budget planning | ⚠️ Partially implemented (`budget` preset is the student profile; no "student" label exists) |
| Dynamic budget recalculation | ⚠️ Partially implemented (planners live-recalculate ✅; saved trips static except guide sync) |
| Per-person / group calculations | ✅ Fully implemented and tested |
| Estimated vs. actual spending | ❌ **Missing** (no actuals tracking anywhere; `itinerary_items.cost` substrate exists but connects to nothing) |
| Transport/accommodation/food/activities/guide integration | ✅ Fully implemented and tested (guide sync re-verified in local staging) |

**Four genuine defects found and fixed during the audit** (115/115 tests, lint + build green):

1. Saved-trip headline total could differ from the sum of its own budget lines by up to ৳25 (homepage round-to-50 preview value was stored). Now `trips.budget` = exact line sum via new pure `tripBudgetAmounts()`.
2. `estimateBudget` returned `Infinity`/`NaN` for zero/negative/NaN travellers or nights (latent — UI steppers clamp today). Domain now floors counts ≥ 1 / ≥ 0.
3. Saved-trip budget line labels were always English, even in Bengali mode. Now localized via `budgetItemText()` (+1 key both languages); personalized `Guide: …` labels preserved.
4. Currency grouping was inconsistent (`en-IN` lakh grouping on 4 pages vs canonical `en-US` in `formatBdt`) — same amount rendered two ways. Standardized to `en-US`.

**Prioritized plan for the gaps** (detail in `BUDGET_SYSTEM_AUDIT.md` §9): P1 estimated-vs-actual (design decision first), P2 recalculate saved-trip estimates on edit, P3 unify the two estimation engines (homepage formula ≠ planner formula), P4 fixed-budget auto-fit + Student preset label, P5 require destination prices in admin content (NULL→0 latent edge), P6 Dashboard "Planned spend" includes completed trips (semantics). No production data was modified; no interface was redesigned.
