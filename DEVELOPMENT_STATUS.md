# TripMate Bangladesh — Development Status

Last updated: 2026-11-28
Current phase: **Phase 8 — Speed and quality (complete; deploy pending)**
Backend: **Supabase Free** (Postgres + Auth + Row Level Security)
Frontend host target: **Cloudflare Workers (Static Assets) Free**

This document is the single source of truth for what is built, what is scaffolded,
what is missing, and what comes next.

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
| Tests | Vitest | `npm test`; 11 unit tests |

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
| 8 | Speed & quality: WebP images, bundle split, tests + CI, accessibility | **Complete; deploy pending** |
| 9 | Content & discovery: more destinations, durations, map, compare | Next |
| 10 | Accounts & polish: password reset, avatars, Bengali, analytics, PWA | Not started |
| 11 | Itinerary editor, AI assistant, admin panel | Deferred |

**Delivery order note:** reliability, deployment, and performance now come before the
itinerary editor, AI assistant, and admin panel. The goal is to make the current product
usable, shareable, and hard to break before adding larger features.

---

## 3. What works today

- **Homepage** — fully preserved; interactive search, budget preview, FAQ, newsletter.
- **Routing** — all 16 URLs plus a 404; deep links work with SPA fallback.
- **Shared shell** — one Navbar, Footer, auth modal, and toast provider.
- **Real authentication** — email/password register, login, logout, persistent session.
- **Protected routes** — `/dashboard`, `/saved-trips`, `/profile` redirect to `/login`.
- **Profile** — edit name, phone, bio, avatar URL; change password; sign out.
- **Navbar** — signed-in user menu (desktop) and account block (mobile).
- **Dashboard** — greeting, live trip/saved-destination counts, quick actions.
- **Explore** — search, travel-style cards, featured destinations, and planner hand-off.
- **Destinations** — searchable, filterable directory synced to `?q=` and `?category=`.
- **Destination details** — hero, cost stats, highlights, attractions, restaurants, related
  places, save button, and a plan CTA that preselects the destination on the homepage.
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
- **Database** — 6 tables, indexes, RLS policies, profile trigger, 8 seeded destinations.
- **Performance** — UI images converted to WebP (roughly 57% smaller), route-level lazy
  loading, and vendor chunks for React, Supabase, Framer Motion, and icons.
- **Quality** — Vitest unit tests for budget estimates, suggestions, and auth errors; a
  GitHub Actions CI workflow runs lint, test, and build on every push and pull request.
- **Accessibility** — skip-to-content link, labelled forms and icon buttons, focus-visible
  rings, `role="alert"` form errors, and reduced-motion support.
- **Quality gates** — `npm run lint`, `npm test`, and `npm run build` all pass.

### One-time setup still required

The database schema must be applied once before profile features work:

1. Open your Supabase project → **SQL Editor** → **New query**.
2. Paste the entire contents of `supabase/setup.sql`.
3. Click **Run**. It is idempotent and safe to re-run.

`supabase/migrations/20251126000000_init.sql` and `supabase/seed.sql` are the
split versions for future CLI use.

---

## 4. Database

Tables: `profiles`, `destinations`, `trips`, `itinerary_items`,
`budget_items`, `saved_destinations`.

- `destinations` is publicly readable.
- All user-owned tables are protected by RLS (`auth.uid()` owner checks).
- `handle_new_user()` creates a profile automatically on signup.
- `is_admin()` is a security-definer helper for future admin policies.
- `profiles.role` defaults to `user`.
- Saving a plan writes one `trips` row, three `itinerary_items`, and four `budget_items`
  (transport, accommodation, food, activities).

---

## 5. Intentionally not implemented yet

- Trip editing, rescheduling, itinerary editor, and map. The `/search-results` route
  stays a placeholder; destination search lives at `/destinations?q=`.
- Saving a budget directly to a trip (the planner currently hands off to the trip form).
- Budget history and deeper dashboard reporting.
- AI assistant and admin UI (Phase 11, deferred).
- Password-reset UI (needs custom SMTP; built-in email is limited).
- Avatar uploads (URL field only; Supabase Storage comes later).

---

## 6. Known issues / limitations

1. **One-time SQL step.** Auth works without it, but profiles, destinations, and trips need the schema.
2. **Email confirmation is disabled** for the demo. Password-reset emails need SMTP.
3. **Initial JS is split into vendor chunks.** The entry is ~118 kB; React (~258 kB),
   Supabase (~218 kB), and Framer Motion (~143 kB) load as separate cached chunks.
4. **Avatar is a URL field**; no file upload yet.
5. **Trips can be deleted, but not edited or rescheduled yet.** Duplicate saves open the existing trip.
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
- No credentials are logged.

---

## 9. Decisions resolved

- **Backend/database:** Supabase Free.
- **Frontend host:** Cloudflare Workers (Static Assets) Free.
- **Email confirmation:** disabled for the demo.
- **Maps:** deferred (Leaflet + OpenStreetMap is the planned free option).
- **AI provider:** deferred to Phase 11.
- **Deployment:** Cloudflare Workers (Static Assets), via the GitHub integration.
- **Uptime:** daily GitHub Action plus optional UptimeRobot monitor.

---

## 10. Deploy checklist

1. Push the repository to GitHub.
2. Cloudflare dashboard → **Workers & Pages** → **Create** → **Workers** →
   **Connect to Git** (or import the existing Worker project).
3. Build command `npm run build`; deploy command `npx wrangler deploy`; Node 22 (`.nvmrc`).
   `wrangler.jsonc` points static assets at `dist` and enables SPA fallback.
4. Add `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_SITE_URL` env vars.
5. Deploy, then add the live Workers URL to Supabase **Authentication → URL Configuration**.
6. The live Workers URL is already used in `public/robots.txt`, `public/sitemap.xml`, and
   the `index.html` OG image tags. Update them if a custom domain is added.
7. Add GitHub secrets `SUPABASE_URL` and `SUPABASE_ANON_KEY`, then run the keepalive
   workflow once.
8. Verify: register, save a trip, print/share it, open a deep link, and check
   `/robots.txt` and `/sitemap.xml`.

## 11. Next step

**Phase 9:** content and discovery — more destinations, trip-duration guidance, a free map,
and a compare view. Phase 8 is complete once these changes are deployed and CI is green.
