# TripMate Bangladesh — Handoff

Written: 2026-12-16 (Asia/Dhaka). Every claim below was true at write time;
branches, deploys, and schemas move — re-check git/DB state before acting. Live site:
https://tripmate-bangladesh.tanbin47-mcpsc.workers.dev · Repo:
github.com/tanbin-boop/tripmate-bangladesh (branch `main`).

## Suggested skills for the next agent

Call these via the Skill tool before corresponding work:
- `brainstorming` — before any new phase (process contract below).
- `ui-ux-pro-max` — visual/layout audits and redesigns.
- `tdd` / `test-driven-development` — every data-layer change (RED first, watch it fail).
- `executing-plans` — run an approved plan task-by-task (owner chose Native/inline).
- `verification-before-completion` — before claiming any fix complete.
- `finishing-a-development-branch` — merge/push/cleanup at phase end (owner's proven flow: merge to main, push, delete branch).

## Owner working agreements (binding)

1. **Explain before building:** before each phase, explain in novice-friendly words what
   it includes, what it adds, and what visibly changes; proceed only after owner says go.
   (Recorded in `DEVELOPMENT_STATUS.md` header.)
2. **Ponytail mode full:** minimum complete diff, no unrequested abstractions/deps,
   `shortcut:` comments for deliberate ceilings.
3. **Everything free:** no paid tiers/API keys. Supabase Free + Cloudflare Workers Free.
4. **Novice owner:** step-by-step click instructions for anything they must do in
   Supabase/Cloudflare; plain language; they run SQL snippets only when told, verbatim.
5. **Visual verification:** builder screenshots changed pages (desktop+mobile) via
   headless Chrome + dev server before handover, whenever the page is reachable
   logged-out. Never ask for credentials/passwords.

## Current state (verified 2026-12-16)

- `main` working tree holds Phase 19 (commit/push pending at handoff write). `npm test`
  109/109, lint clean, build clean.
- Host: Cloudflare Workers (Git integration; one transient deploy error 10013 seen,
  retry fixed it). Backend: Supabase Free (Postgres/Auth/Storage, RLS everywhere).
- Single source of truth: `DEVELOPMENT_STATUS.md` (phases, known issues, deploy steps).
- Specs/plans for shipped work: `docs/superpowers/specs/` + `docs/superpowers/plans/`
  (do not duplicate their content; read `DEVELOPMENT_STATUS.md` §2–3 for the summary).

## Admin features — database verification (done this session, read-only)

Method: repo SQL grants/policies read + live REST probes with the anon key + RPC
presence checks. Anon 42501 on private tables is expected (grants are
authenticated-only and verified in your successful live tests).

| Admin feature | DB dependency | Status |
| --- | --- | --- |
| Travellers (`/admin/users`) | `profiles` + `user_roles` select/update grants; audit insert | ✅ verified live (suspend/restore tested) |
| Guide applications (`/admin/guides`) | `admin_review_guide` RPC, `guide_profiles`, private `guide-documents` bucket | ✅ RPC present deployed (PGRST202 = exists, params required) |
| Bookings oversight (`/admin/bookings`) | `guide_bookings` read-all grant | ✅ |
| Trips (`/admin/trips`) | `trips` select grant | ✅ read-only by design |
| Content — destinations | write grant was **missing**; fixed in repo + owner ran grant SQL | ✅ save verified in DB (Kuakata image row updated) |
| Content — reviews | `reviews` write grant; public query filters `published` | ✅ |
| Reports inbox + guide actions | `reports` grants; `guide_profiles.is_hidden`; suspend via `profiles` | ✅ |
| Traveller → report guide | `reports` insert (own-report RLS) | ✅ (button hidden on own profile; submit-time guard too) |
| Activity log (`/admin/activity`) | `admin_audit_logs` select+insert grants | ✅ |
| Storage `guide-photos` | public bucket | ✅ public object HTTP 200 |

All six RPCs (`save_guide_profile`, `admin_review_guide`, `create_guide_booking`,
`respond_to_guide_booking`, `submit_guide_review`, `sync_guide_booking_budget`) exist
in the deployed DB (PGRST202 param-match responses, not "function not found").

Known admin limits to keep repeating honestly:
- Suspension blocks **new bookings only** (login/respond/cancel/review still work —
  full lockout needs an SQL/RPC change, deferred).
- Homepage/destination/guide images: DB `image_url` now wins over built-in overrides;
  homepage reads live DB via `useDestinations()`.

## Work shipped this session (all merged to main; see specs/plans for detail)

1. **14.1** Avatar uploads (Storage, auto-save on upload) + password reset pages.
2. **14.3** Hand-written PWA service worker (cache `tripmate-v2`) + manifest;
   env-gated Umami analytics **built but OFF** (owner: enable at launch/promotion —
   remind them then; needs `VITE_UMAMI_WEBSITE_ID` in Cloudflare + redeploy).
3. **14.2** Bengali toggle (zero-dep dictionaries, `tripmate-lang` persistence):
   nav/footer/homepage-hero/auth translated; inner pages + FAQ answers + testimonial
   quotes still English (sweep remainder); Bengali copy needs native proofread.
4. **15/G** Admin dashboard: users (search/suspend/restore+audit), bookings oversight,
   trips list. `DashboardShell` already unified portals. Guide SQL split into
   `supabase/migrations/guides_admin/00–15` (canonical `guides_admin.sql` unchanged).
5. **16/H** Content mgmt (destination CRUD + image upload, review moderation),
   traveller guide-reporting + admin reports inbox (suspend/hide guide actions),
   activity log.
6. **17 (map part)** Leaflet/OpenStreetMap on destination + guide pages (lazy chunk,
   code-keyed coords in `src/data/destinationCoords.ts`); search engine deferred
   until >50 listings (currently 9 destinations).
7. **18** Trip editing (inline panel: dates/destination/status/notes), itinerary
   editor (add/edit/move/delete), dashboard planned-spend + next-trip cards.
8. **Fixes along the way:** guide header stacking/contrast redesign, cover-photo
   validation (HEIC guidance) + 16/9 crop parity, destinations write-grant,
   homepage reads DB images (admin uploads now appear on landing page cards).
9. **19** Site-wide dark mode (navbar/portal toggles, OS default + persisted, anti-flash
   script, token sweep across every page) and AI itinerary assistant on saved trips
   (“Suggest a plan” → Groq via `worker/index.ts` `/api/assistant` → preview → add).
   Worker verifies Supabase session and enforces 20/day via `supabase/assistant.sql`;
   Groq key stays server-side. Itinerary list is day-grouped.

## Deferred / next (in order)

1. **Phase 19 owner setup + verification:** run `supabase/assistant.sql`, set Worker
   secrets/vars (`GROQ_API_KEY`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, optional
   `GROQ_MODEL`), redeploy, then test dark-mode persistence and one assistant suggestion.
2. **Analytics switch-on reminder** at launch/promotion (see above).
3. **Native-speaker proofread of Bengali** (full traveller-facing sweep shipped; portals stay English).
   Working list generated at `docs/BENGALI_PROOFREAD.md` — send it to a native speaker,
   then apply the corrections column back into `bn.ts` / data files.
4. **Full suspension gating** (SQL change to respond/cancel/review RPCs) if abuse appears.
5. **Custom SMTP** for password-reset email volume (built-in mailer is rate-limited).
6. **Search upgrade** when listings pass ~50.
7. Minor deferreds per phase reviews (recorded in git history/specs): activity page
   swallows profile-fetch errors; inactive report-card hide-state staleness;
   map a11y (`role="img"`) and touch-scroll over maps. (Fixed: fractional traveller
   validation + localized booking errors, UTC "next trip"/TripSearch midnight edge,
   map popup labels bound as text — see git history.)

## Owner-only pending items

- Run `supabase/assistant.sql` in the Supabase SQL Editor (creates the AI quota table/function).
- Create a free Groq API key, then set Cloudflare Worker secrets `GROQ_API_KEY` and
  `SUPABASE_ANON_KEY` plus variable `SUPABASE_URL`, and redeploy.
- (Already done previously: destinations grant SQL.)

## Environment notes for the next agent

- Headless visual checks that work here: start `npm run dev` (port auto-picks, was
  5175), launch Chrome `--headless=new --remote-debugging-port=9222` with a temp
  `--user-data-dir`, drive it with a small Node CDP script (navigate, wait ~7–12s for
  lazy chunks, `Page.captureScreenshot`, mobile via
  `Emulation.setDeviceMetricsOverride`). Plain `--screenshot` fires too early on
  lazy pages; `--virtual-time-budget` hangs on this SPA — avoid both.
- Dev `.env.local` anon key works for REST reads; production Cloudflare vars may differ.
- `wrangler` is not installed locally (`npx wrangler` hangs); the assistant Worker is
  typechecked + unit-tested with a mocked fetch and deploys via Cloudflare Git integration.
- Screenshot helpers may still exist in `$TMPDIR` (`shot.mjs`, `eval.mjs`) — recreate
  if gone; don't commit them.
