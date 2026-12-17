# TripMate Bangladesh — Development Status

Last updated: 2026-12-16
Current phase: **Phase 19 — Itinerary polish, AI assistant, site-wide dark mode (code complete; owner setup + verify in production)**
Backend: **Supabase Free** (Postgres + Auth + Row Level Security)
Frontend host target: **Cloudflare Workers (Static Assets) Free**

This document is the single source of truth for what is built, what is scaffolded,
what is missing, and what comes next.

**Working agreement (owner request, 2026-12-15):** before starting any phase, explain
in plain, novice-friendly words what the phase includes, what it adds to the website,
and what visible changes the owner can expect. Only proceed after the owner says go.

---

## 1. Stack

| Layer | Choice | Notes |
| --- | --- | --- |
| UI | React 19 + TypeScript | Existing homepage preserved |
| Build | Vite 8 | `npm run dev` / `npm run build` |
| Styling | Tailwind CSS v4 | Design tokens in `src/index.css` |
| Animation | Framer Motion | Reduced-motion respected |
| Icons | lucide-react | No emoji icons |
| Routing | react-router-dom 7 | Lazy-loaded non-home routes |
| Backend | Supabase (Postgres, Auth) | Free plan |
| Auth client | `@supabase/supabase-js` | Publishable key only |
| Hosting | Cloudflare Workers (Static Assets) | `wrangler.jsonc` SPA fallback |
| Lint | oxlint | `npm run lint` |
| Tests | Vitest | `npm test`; 109 unit tests |

---

## 2. Phase status

| Phase | Scope | Status |
| --- | --- | --- |
| 1 | Audit, routing, shared layout, backend schema | **Complete** |
| 2 | Authentication, profile, protected routes | **Complete** |
| 3 | Destination explore/details, search, saved destinations | **Complete** |
| 4 | Normal trip planner + results | **Complete** |
| 5 | Budget planner + optimization engine | **Complete** |
| 6 | Reliability: trip delete/duplicate, fallback, error boundary | **Complete** |
| 7 | Deploy & share: Cloudflare, uptime ping, SEO, sitemap, print/share | **Complete** |
| 8 | Speed & quality: WebP images, bundle split, tests + CI, accessibility | **Complete; live** |
| 9/A | Guide/admin roles, schema, RLS, storage, route guards, portal shells | **Complete; verified** |
| 10/B | Guide registration, photo/ID upload, verification, admin review | **Complete; verified** |
| 11/C | Public guide marketplace: directory, profiles, filters | **Complete; verified** |
| 12/D | Guide services, BDT pricing, group limits, availability | **Complete; verify** |
| 13/E | Booking requests: accept/decline, date blocking, notifications | **Code complete; verify** |
| 14/F | Traveller guide selection, budget integration, post-trip reviews | **Code complete; verify** |
| 14.1 | **Avatar uploads** (Supabase Storage), **password reset** (built-in mailer) | Code complete; verify |
| 14.2 | **Bengali (bn-BD) i18n** — toggle + full site sweep, numbers in BDT | Code complete; verify. Proofread pending |
| 14.3 | **PWA** (hand-written SW + manifest); **Analytics** (Umami, env-gated) | PWA code complete; verify. Analytics built, **on hold** |
| 15/G | Full admin dashboard: users, guides, trips, bookings + search | Code complete; verify |
| 16/H | Content management, reports, moderation, audit UI | Code complete; verify |
| 17 | **Map (Leaflet/OSM)**; search upgrade when >50 listings | Map code complete; verify. Search deferred |
| 18 | Accounts & polish: **trip editing/rescheduling**, dashboard reporting | Code complete; verify |
| 19 | Itinerary polish, AI assistant (Groq via Worker), dark mode | Code complete; owner setup + verify |

**Delivery order note:** reliability, deployment, and performance came first. The guide
marketplace and administrator portal now take priority over the remaining content polish,
itinerary editor, and AI assistant. Admin login and manual guide review are built early so
the marketplace never dead-ends.

**Updated priority (post Phase 14/F):**
1. Verify Phase 14/F in production (run SQL, two-account test)
2. Phase 14.1 — Avatar uploads + password reset (**code complete; verify**)
3. Phase 14.2 — Bengali i18n (**full sweep code complete; verify** + native proofread)
4. Phase 14.3 — PWA (**code complete; verify**); analytics **on hold** until launch/promotion (see §11)
5. Phase 15/G — Admin dashboard (**code complete; verify**)
6. Phase 16/H — Content management (**code complete; verify**)
7. Phase 17 — Map (**code complete; verify**); search upgrade deferred until >50 listings
8. Phase 18 — Trip editing (**code complete; verify**)
9. Phase 19 — AI itinerary assistant + dark mode (**code complete; verify**)

---

## 3. What works today

- **Homepage** — fully preserved; interactive search, budget preview, FAQ, newsletter.
- **Routing** — all public URLs plus guide/admin portal routes and a 404; deep links work with SPA fallback.
- **Shared shell** — one Navbar, Footer, auth modal, and toast provider.
- **Real authentication** — email/password register, login, logout, persistent session.
- **Protected routes** — `/dashboard`, `/saved-trips`, `/bookings`, `/profile`, and guide booking requests redirect to `/login`.
- **Profile** — edit name, phone, bio; upload/remove a profile photo (Supabase Storage,
  JPG/PNG/WebP ≤ 5 MB, URL paste kept as a fallback); change password; sign out.
- **Password reset** — `/forgot-password` emails a link (Supabase built-in mailer) and
  `/reset-password` sets a new password; a "Forgot password?" link sits on the login form.
- **Language toggle** — EN/বাংলা switch in the navbar (persisted); navigation, footer,
  homepage hero, and auth form translate, with English fallback for untranslated strings.
- **PWA** — hand-written service worker (offline homepage fallback) and manifest.
- **Maps** — lazy Leaflet/OpenStreetMap cards on destination pages and guide service areas;
  coordinates keyed by slug in `src/data/destinationCoords.ts`.
- **Analytics (built, OFF)** — Umami loads only when `VITE_UMAMI_WEBSITE_ID` is set;
  intentionally left unset for now (owner decision 2026-12-15). Enable at launch — see §11.
- **Admin dashboard** — `/admin/users` (search by name/phone, suspend/restore with audit
  log), `/admin/bookings` (status-filtered oversight), `/admin/trips` (site-wide read-only
  list), on top of the existing guide review queue. No new SQL was required.
- **Content & moderation** — `/admin/content` edits destinations without code and moderates
  reviews (hide/restore/remove); travellers report guides from public profiles;
  `/admin/reports` handles cases with suspend/hide actions; `/admin/activity` shows the audit log.
- **Navbar** — signed-in user menu (desktop) and account block (mobile), including My bookings.
- **Dashboard** — greeting, live trip/booking/saved-destination counts, planned-spend total,
  next upcoming trip, quick actions.
- **Trip editing** — owners edit trips inline (dates/destination/status/notes) and manage
  itinerary items (add/edit/move/delete) from the trip page; no delete-and-redo needed.
- **Explore** — search, travel-style cards, featured destinations, and planner hand-off.
- **Destinations** — searchable, filterable directory synced to `?q=` and `?category=`.
- **Destination details** — hero, cost stats, highlights, attractions, restaurants, related
  places, save button, and a plan CTA that preselects the destination on the homepage.
- **Destination imagery** — refreshed photos for Cox's Bazar, Sylhet, Sajek Valley, and
  Kuakata; added Sundarbans as a featured wildlife destination. Images use versioned
  filenames so the long-lived `/images/*` cache does not keep stale files.
- **Saved destinations** — heart/save buttons across tiles and detail pages; the saved list
  appears on `/saved-trips`; signed-out users get the auth modal.
- **Trip saving** — “Save this plan” creates a real trip, three itinerary items, and a
  four-line budget breakdown; signed-out users get the auth modal.
- **Trip details** — `/trip/:id` shows status, destination, dates, travellers, itinerary,
  budget breakdown, and estimated total.
- **Budget planner** — `/budget-planner` with destination/origin, travellers, nights,
  Budget/Comfort/Premium presets, fine-tune controls, target-budget fit, category
  breakdown, “ways to save” suggestions, and a style comparison. Hands off to the
  homepage planner with the destination preselected.
- **Reliability** — static destination fallback when Supabase is unreachable, an app-wide
  error boundary, duplicate-trip detection, and trip deletion from the trip detail page.
- **Share and print** — every trip detail page can copy a plain-text summary, use the
  native share sheet on mobile, or print a clean PDF-ready layout.
- **SEO** — per-page titles, descriptions, canonical URLs, Open Graph and Twitter tags;
  `public/robots.txt` and `public/sitemap.xml` are included.
- **Deploy config** — `wrangler.jsonc` for Workers static assets with SPA fallback,
  `public/_headers` for security and caching, and `.nvmrc` for Node 22.
- **Uptime ping** — `.github/workflows/keepalive.yml` pings Supabase daily so the free
  project does not pause after 7 days idle (needs two GitHub secrets).
- **Saved trips** — real Supabase query with loading, error, and empty states, plus the
  saved-destinations section; saved trips link to their detail page.
- **Database** — core planning tables plus guide marketplace and admin tables, indexes,
  RLS policies, triggers, and 9 seeded destinations.
- **Performance** — UI images converted to WebP (roughly 57% smaller), route-level lazy
  loading, and vendor chunks for React, Supabase, Framer Motion, and icons.
- **Quality** — Vitest unit tests for budget estimates, suggestions, auth errors, role
  helpers, guide list/status helpers, service pricing validation, and calendar dates; a
  GitHub Actions CI workflow runs lint, test, and build on every push and pull request.
- **Accessibility** — skip-to-content link, labelled forms and icon buttons, focus-visible
  rings, `role="alert"` form errors, and reduced-motion support.
- **Guide/admin foundation (Phase 9/A)** — `user_roles` with `traveler`, `guide`, and
  `admin`; guide profiles, services, service areas, verification documents, availability,
  bookings, reviews, notifications, reports, and immutable admin audit logs.
- **Role-aware auth** — `AuthProvider` loads database roles; guide/admin logins reject
  accounts without the required role; traveller login is unchanged. Administrators can
  enter the guide portal, but guides cannot enter the admin portal.
- **Portal shells** — `/guide` and `/admin` are outside the public layout, use their own
  sidebar shells, and are protected by `RequireRole` on the client plus RLS in the database.
  Role-aware links appear in the account menu only for authorised users.
- **Private verification storage** — `guide-photos` (public) and `guide-documents`
  (private) buckets with owner/admin storage policies.
- **Guide application (Phase 10/B)** — authenticated travellers can apply at
  `/guide/apply`, create or edit their profile, upload profile and cover photos, choose
  service areas, and join the guide portal without waiting for approval.
- **Guide verification** — `/guide/verification` uploads National ID, passport, driving
  licence, or other documents to the private bucket; rejected guides can read reviewer
  notes and resubmit.
- **Admin guide review** — `/admin/guides` filters open/approved/rejected applications;
  `/admin/guides/:id` shows profile, service areas, and signed document links with approve,
  reject, and under-review actions. Decisions write a notification and audit-log entry.
- **Profile visibility** — guide accounts stay private until an admin approves them; public
  marketplace queries only see approved, active, non-hidden guides.
- **Public guide directory (Phase 11/C)** — `/guides` lists approved guides with search,
  destination, and language filters. Cards show photos, base district, languages,
  specialties, experience, and service areas.
- **Public guide profiles** — `/guides/:id` shows the approved guide’s story, service-area
  links, languages, experience, and a verified badge. Private documents and full legal names
  are never exposed.
- **Guide services and BDT pricing (Phase 12/D)** — `/guide/services` creates, edits, hides,
  and deletes services with half-day, full-day, hourly, per-person, or custom pricing.
  Services store group limits plus included and excluded items. Public profiles show active
  services and a starting price; inactive services stay private.
- **Guide availability** — `/guide/availability` is a month calendar for marking dates
  available or unavailable, with optional notes. Only today and future dates are public.
  Public profiles show the next available date.
- **Guide booking requests (Phase 13/E)** — travellers open `/guides/:id/book` from a public
  profile, choose an active service, dates, group size, and notes, and send a free request.
  `/bookings` lists their requests, statuses, guide replies, and cancellation action.
- **Guide booking inbox** — `/guide/bookings` shows pending, accepted, completed, and closed
  requests with traveller name, phone, service, dates, group size, BDT total, and notes.
  Guides can accept, decline, mark completed, or cancel accepted bookings.
- **Booking safety** — prices are calculated server-side from the selected service; pending
  requests are allowed to overlap, but accepting checks guide availability and the GiST
  exclusion constraint blocks overlapping accepted/confirmed dates. Every status change
  writes an in-app notification for the other party.
- **Trip budget integration (Phase 14/F)** — travellers can attach a booking request to a
  saved trip. When the guide accepts, `sync_guide_booking_budget` adds the agreed BDT price
  to that trip's `budget_items` and recalculates `trips.budget`; declining or cancelling
  removes it. Trip details list linked guide bookings and the Find a guide CTA.
- **Post-trip reviews (Phase 14/F)** — completed bookings can be reviewed once from
  `/bookings`. `submit_guide_review` validates ownership and completion, snapshots the
  reviewer name, and notifies the guide. Public profiles show published reviews and the
  rating summary.
- **Starting prices in the directory** — `/guides` cards show “From ৳…” when an approved guide
  has at least one active service.
- **District dropdown** — guide applications choose a base district from all 64 districts,
  grouped by division, instead of typing a free-text location.
- **Public discovery links** — “Guides” is in the main navigation, footer, and sitemap;
  `/guides` stays indexable while the private `/guide/` portal is blocked in robots.
- **Dark mode (Phase 19)** — moon/sun toggle in the navbar and both portal shells; follows
  the OS preference on first visit, persists in localStorage (`tripmate-theme`), and avoids
  a flash of light theme on load. Every public page, auth page, and portal uses theme tokens.
- **AI itinerary assistant (Phase 19)** — on a saved trip, “Suggest a plan” asks Groq
  (free tier) through the Cloudflare Worker at `/api/assistant` and shows a preview of up to
  18 day-grouped items; nothing saves until the traveller clicks “Add N to itinerary”.
  Only destination, dates, travellers, budget, and existing activity titles are sent.
  The Worker verifies the Supabase session and enforces a server-side quota of 20
  suggestions per user per day (`supabase/assistant.sql`). The Groq key never reaches the browser.
- **Quality gates** — `npm run lint`, `npm test` (109 tests), and `npm run build` all pass.

### One-time setup still required

The base schema must be applied once before profile features work:

1. Open your Supabase project → **SQL Editor** → **New query**.
2. Paste the entire contents of `supabase/setup.sql`.
3. Click **Run**. It is idempotent and safe to re-run.

Then apply the guide/admin foundation:

4. Run `supabase/guides_admin.sql` in a new SQL Editor query.
5. Create the admin auth user in **Authentication → Users** (never in code).
6. Run `supabase/admin_setup.sql` to assign the `admin` role to
   `tanbin47.mcpsc@gmail.com`.
7. Add `<siteUrl>/reset-password` to **Authentication → URL Configuration → Redirect URLs**
   so password-reset links return to the app.
8. Run `supabase/assistant.sql` to create the AI quota table and `consume_assistant_quota()`.
9. In Cloudflare → the Worker → **Settings → Variables and Secrets**, add secrets
   `GROQ_API_KEY` and `SUPABASE_ANON_KEY`, and the variable `SUPABASE_URL` (optional
   `GROQ_MODEL`, default `openai/gpt-oss-120b`), then redeploy.

Phase 10/B added the guide self-service policy and the `save_guide_profile` /
`admin_review_guide` RPCs. Re-run the current `supabase/guides_admin.sql` once if you applied
an earlier copy; it is idempotent. Phase 13/E adds booking snapshot columns and the
`create_guide_booking`, `respond_to_guide_booking`, and `cancel_guide_booking` RPCs.
Phase 14/F adds `guide_bookings.trip_id`, `budget_items.guide_booking_id`,
`reviews.reviewer_name`, the `sync_guide_booking_budget` helper, and the
`submit_guide_review` RPC. Run `guides_admin.sql` once more before testing the full flow.
It also keeps the public `guide_directory` view free of private legal names.

`supabase/migrations/20251126000000_init.sql`, `supabase/migrations/20261201000000_guides_admin.sql`,
and `supabase/seed.sql` are the split versions for future CLI use.

---

## 4. Database

Core tables: `profiles`, `destinations`, `trips`, `itinerary_items`,
`budget_items`, `saved_destinations`.

Guide/admin tables: `user_roles`, `guide_profiles`, `guide_service_areas`,
`guide_services`, `guide_verification_documents`, `guide_availability`,
`guide_bookings`, `reviews`, `notifications`, `reports`, and `admin_audit_logs`.

- `destinations` is publicly readable.
- All user-owned tables are protected by RLS (`auth.uid()` owner checks).
- `handle_new_user()` creates a profile and a `traveler` role on signup.
- `is_admin()` reads `user_roles`; `has_role()` checks any role; `is_public_guide()`
  gates marketplace visibility.
- `profiles.role` defaults to `user` for legacy compatibility; access control now uses
  `user_roles`. Profile and guide column-protection triggers stop non-admins from
  escalating roles, verification status, or visibility.
- Guide applications require an active account. Public marketplace queries only see
  approved, active, non-hidden guides.
- `guide_bookings` stores traveller name/phone and service-title snapshots so guides can
  manage requests without reading private profiles. A GiST exclusion constraint blocks
  overlapping accepted or confirmed dates for the same guide.
- Booking writes go through security-definer RPCs: `create_guide_booking` calculates the
  BDT total from the selected service, checks availability and overlaps, optionally links a
  saved trip, and notifies the guide; `respond_to_guide_booking` handles
  accept/decline/complete/cancel, syncs the trip budget, and notifies the traveller;
  `cancel_guide_booking` lets the traveller cancel pending or accepted requests and removes
  the linked budget item.
- `sync_guide_booking_budget` upserts or deletes the `guide` budget item and recalculates
  `trips.budget` on every status change. `submit_guide_review` allows one review per
  completed booking and snapshots `reviews.reviewer_name`.
- Storage buckets: `guide-photos` (public read) and `guide-documents` (private, owner and
  admin only).
- Saving a plan writes one `trips` row, three `itinerary_items`, and four `budget_items`
  (transport, accommodation, food, activities). `guide` is now a valid budget category
  for the upcoming marketplace integration.

---

## 5. Intentionally not implemented yet

- Budget history (per-trip budget snapshots over time). The `/search-results` route
  stays a placeholder; destination search lives at `/destinations?q=`.
- Saving a budget directly to a trip (the planner currently hands off to the trip form).
- Conversational AI chat or auto-applying suggestions (Phase 19 ships a one-shot preview only).
- **Custom SMTP** for production email volume — password-reset emails currently use
  Supabase's built-in mailer.
- **Bengali (bn-BD) proofreading** — the full traveller-facing sweep shipped (inner pages,
  FAQ answers, testimonial quotes, validation messages); guide/admin portals remain English
  by design. Copy still needs native-speaker proofreading before launch.
- **Push notifications / install prompt UI** — PWA shell only; no push in Phase 14.3.

---

## 6. Known issues / limitations

1. **Three SQL steps.** Auth works without them, but profiles/trips need `supabase/setup.sql`, guide/admin portals need `supabase/guides_admin.sql`, and the admin role needs `supabase/admin_setup.sql`. Re-run `guides_admin.sql` after pulling the guide phases.
2. **Email confirmation is disabled** for the demo. Password reset uses Supabase's built-in
   mailer (free, rate-limited, and on the free tier often project-team addresses only).
   Configure custom SMTP (SendGrid/Resend) before relying on reset emails in production.
3. **Initial JS is split into vendor chunks.** The entry is ~118 kB; React (~258 kB),
   Supabase (~218 kB), and Framer Motion (~143 kB) load as separate cached chunks.
4. **Avatars share the `guide-photos` bucket** (each user's own `{uid}/` folder); no
   dedicated bucket and no server-side resizing yet.
5. **Trips are now editable/reschedulable** (Phase 18). Duplicate saves open the existing trip.
6. **Attractions and restaurants are sample data** in `src/data/destinationExtras.ts`; no venue tables yet.
7. **Budget estimates use sample prices** and a Dhaka-weighted transport base; other origins use a 12% factor. Not live quotes.
8. **Destination fallback has no database IDs.** If the seed is missing or Supabase is unreachable, the directory shows the built-in 8 destinations; saving is disabled until live data returns.
9. **Cloudflare env vars** must be set in the dashboard for production:
   `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_SITE_URL`.
10. **Supabase free pauses after 7 days idle.** Run the keepalive workflow (add
    `SUPABASE_URL` and `SUPABASE_ANON_KEY` as GitHub secrets) or point a free
    UptimeRobot monitor at the Supabase REST endpoint.
11. **Live URL:** `https://tripmate-bangladesh.tanbin47-mcpsc.workers.dev`.
    Sitemap, robots, and OG image tags use this URL; update them if a custom domain is added.
12. **Social preview images use JPG.** UI images are WebP; destination OG tags point at the
    matching JPG for maximum platform compatibility.
13. **Admin account is manual.** Create the admin auth user in Supabase Dashboard, then run
    `supabase/admin_setup.sql`. Admin self-registration is intentionally impossible.
14. **Portal entry points are role-aware.** The account menu shows Guide portal for guides
    and admins, and Admin portal for admins; direct URLs also work at `/guide/login` and
    `/admin/login`.
15. **Roles load from `user_roles` after login.** If the guide/admin SQL has not been run,
    the portals will deny access even for an existing account.
16. **Guide accounts join themselves.** Applying creates the guide profile and inserts the
    `guide` role so the applicant can enter the guide portal while review is pending. Public
    listing still requires admin approval.
17. **Phase 10/B needs the new RPCs.** If the guide form reports a missing function or the
    portal cannot be unlocked, re-run the current `supabase/guides_admin.sql`.
18. **Public guides live at `/guides`.** The private guide portal is under `/guide/`.
    `robots.txt` blocks `/guide/` and exact `/guide$`, so `/guides` stays indexable.
19. **Portal shells** — already unified via shared `DashboardShell` (done in an earlier phase).
20. **`supabase/guides_admin.sql` split** — done: `supabase/migrations/guides_admin/00–15` mirror the canonical file section-by-section (edit canonical first, then re-split).
21. **Search uses Postgres `ilike`.** Add Meilisearch/Algolia when destination/guide count > 50 (Phase 17).

---

## 7. How to run

```bash
npm install
npm run dev      # http://localhost:5173
npm run lint
npm test
npm run build
npm run preview
```

Environment (`.env.local`, git-ignored):

```bash
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-publishable-or-anon-key
VITE_SITE_URL=https://your-worker.your-subdomain.workers.dev
```

Never put the `service_role` / secret key in the frontend.

---

## 8. Security notes

- Only the publishable/anon key ships to the browser; RLS enforces access.
- `.env.local` is git-ignored; `.env.example` is committed.
- All user tables are owner-scoped.
- Guide/admin access is server-enforced through `user_roles` and RLS; client guards are
  convenience only.
- Guide identity documents live in a private bucket and are readable only by the owner
  and admins.
- Admin accounts are created manually in Supabase; there is no public admin signup.
- No credentials are logged.

---

## 9. Decisions resolved

- **Backend/database:** Supabase Free.
- **Frontend host:** Cloudflare Workers (Static Assets) Free.
- **Email confirmation:** disabled for the demo.
- **Maps:** deferred (Leaflet + OpenStreetMap is the planned free option).
- **AI provider:** Groq free tier, called only from the Cloudflare Worker (`/api/assistant`);
  the worker verifies the Supabase session and enforces a 20/day quota per user.
- **Deployment:** Cloudflare Workers (Static Assets), via the GitHub integration.
- **Uptime:** daily GitHub Action plus optional UptimeRobot monitor.
- **Guide marketplace:** one account can be traveller + guide; guides are manually
  reviewed; reviews require a completed booking; notifications are in-app only.
- **Payments:** none for now; bookings store the agreed BDT price.
- **Admin email:** `tanbin47.mcpsc@gmail.com`; admin is assigned via SQL, not code.
- **Content scope:** destinations, guides, packages, and reviews first; venues later.

---

## 10. Deploy checklist

1. Push the repository to GitHub.
2. Cloudflare dashboard → **Workers & Pages** → **Create** → **Workers** →
   **Connect to Git** (or import the existing Worker project).
3. Build command `npm run build`; deploy command `npx wrangler deploy`; Node 22 (`.nvmrc`).
   `wrangler.jsonc` points static assets at `dist` and enables SPA fallback.
4. Add `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_SITE_URL` env vars.
   Add Worker secrets `GROQ_API_KEY` and `SUPABASE_ANON_KEY` plus `SUPABASE_URL` for the
   assistant route (optional `GROQ_MODEL`); the GitHub integration deploys `worker/index.ts`
   (`main` in `wrangler.jsonc`).
5. Deploy, then add the live Workers URL to Supabase **Authentication → URL Configuration**.
6. The live Workers URL is already used in `public/robots.txt`, `public/sitemap.xml`, and
   the `index.html` OG image tags. Update them if a custom domain is added.
7. Add GitHub secrets `SUPABASE_URL` and `SUPABASE_ANON_KEY`, then run the keepalive
   workflow once.
8. Verify: register, save a trip, print/share it, open a deep link, and check
   `/robots.txt` and `/sitemap.xml`.

## 11. Next step

**Phase 14/F verification:** re-run `supabase/guides_admin.sql`, then test with two accounts.

1. As a traveller, save a trip, open an approved guide profile, and send a request from
   `/guides/:id/book` with the saved trip selected.
2. As the guide, accept the request. Open the traveller's trip details and confirm a
   `Guide: …` budget line and the recalculated total appear.
3. Complete the booking from the guide inbox, then leave a review from `/bookings`. Confirm
   the review appears on the public guide profile and a second review is blocked.
4. Cancel another accepted booking and confirm its budget line is removed. Confirm pending
   requests never change the trip budget.

**Phase 14.1 — Avatar uploads + Password reset** (code complete; verify in production)
- Profile photo upload/remove via the `guide-photos` bucket (`{uid}/avatar-…`); URL paste kept.
- `/forgot-password` + `/reset-password` using Supabase's built-in mailer. Add
  `<siteUrl>/reset-password` to Supabase Redirect URLs, then configure custom SMTP
  (SendGrid/Resend) for reliable delivery.

**Phase 14.2 — Bengali (bn-BD) i18n** (code complete; verify in production)
- Zero-dependency dictionaries (`src/lib/locales/`) + `LanguageProvider`; EN/বাংলা toggle
  in the navbar (desktop + mobile), persisted in localStorage (`tripmate-lang`).
- Translated surfaces: navigation + account menu, footer (links/legal), homepage hero,
  trip search, all homepage section headings/cards, newsletter, auth form. Numbers stay
  Western digits with ৳. Follow-up: sweep inner pages; native-speaker proofread of
  Bengali copy before launch.

**Phase 14.3 — PWA shipped; analytics ON HOLD** (owner decision 2026-12-15)
- Hand-written service worker (`public/sw.js`, cache `tripmate-v1`) + manifest:
  network-first navigations with offline homepage fallback, cache-first hashed assets.
- Analytics code is built but intentionally disabled (no `VITE_UMAMI_WEBSITE_ID` set).
  **Remind the owner to enable it when**: the site is publicly launched/promoted, ads or
  social posts start driving traffic, or decisions need visitor numbers. Until then it
  stays at the end of the queue. To enable: free account at cloud.umami.is → add site →
  set `VITE_UMAMI_WEBSITE_ID` in Cloudflare (Settings → Build → Build variables and
  secrets) → redeploy.

**Phase 15/G — Full admin dashboard** (code complete; verify in production)
- `/admin/users` live: search by name/phone, role chips, suspend/restore (audited, self-suspend guarded).
- `/admin/bookings` live: status-filtered oversight of all guide bookings.
- `/admin/trips` live: site-wide read-only trip list.
- Shared `DashboardShell` already existed (no work). `guides_admin.sql` split into
  `supabase/migrations/guides_admin/00–15` (canonical file unchanged). No new SQL to run.

**Phase 16/H — Content management** (code complete; verify in production)
- `/admin/content` live: destination add/edit/delete (no-code), review hide/restore/remove.
- Travellers can report a guide from the public profile (reason + details, signed-in only);
  `/admin/reports` inbox with status workflow, guide suspend/hide actions, and audit logging.
- `/admin/activity`: read-only admin audit log. No new SQL was required.

**Phase 17 — Discovery upgrades** (map shipped; search deferred)
- Leaflet + OpenStreetMap on DestinationDetails ("Where it is") and Guide profiles
  ("Where they guide" pins), lazy-loaded; coordinates in `src/data/destinationCoords.ts`.
- Search upgrade (Meilisearch/Algolia) deferred until destination/guide count passes ~50.

**Phase 18 — Trip editing** (code complete; verify in production)
- Inline trip edit panel (title/destination/origin/dates/travellers/status/notes) on TripDetails.
- Itinerary editor: add/edit/move/delete activities per day.
- Dashboard planned-spend total + next upcoming trip. No new SQL was required.

**Phase 19 — Itinerary polish + AI assistant + dark mode** (code complete; owner setup, then verify)
- Run `supabase/assistant.sql` once; set the Cloudflare Worker secrets/vars listed in §3.
- Verify: toggle dark mode on desktop and mobile (persists after reload), open a saved trip,
  click “Suggest a plan”, review the preview, “Add N to itinerary”, and confirm the daily
  limit returns a friendly message after 20 requests.

**Real-price budget system** (implemented 2026-12-17; audits in `REAL_PRICE_SYSTEM_AUDIT.md`,
design in `STUDENT_BUDGET_ARCHITECTURE.md`)
- `supabase/prices.sql` run in production: `price_records` with 45 labelled sample fixtures
  (owner ran it; verified live via REST probes). Engine in `src/lib/prices.ts`, optimizer in
  `src/lib/studentOptimizer.ts`, admin page `/admin/prices`, student planner `/student-planner`,
  community submissions flow through pending review. Budget planner + homepage migrated onto
  the engine with legacy fallback. Docs: `REAL_PRICE_SYSTEM.md`, `STUDENT_BUDGET_OPTIMIZER.md`,
  `PRICE_DATA_SOURCES.md`, `PRICE_ADMIN_GUIDE.md`, `ZERO_COST_DEPENDENCIES.md`.
- Next: replace fixtures with verified fares (admin, per `PRICE_ADMIN_GUIDE.md`); localize the
  optimizer's English suggestion sentences (known small leftover).
