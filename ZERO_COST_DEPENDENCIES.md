# TripMate — Zero-Cost Dependencies Inventory

Everything the running system depends on, with its cost basis. **No paid services.**
The real-price system added **zero** new external dependencies (one Supabase table,
client-side TypeScript).

| Dependency | Used for | Cost basis | Limits / risks |
|---|---|---|---|
| Supabase (Postgres + Auth + Storage) | Database, auth, guide photos/documents, price records | **Free tier** | DB 500 MB class limits; free projects pause after 7 days idle (daily keepalive workflow in repo); email via built-in mailer is rate-limited until custom SMTP is configured |
| Cloudflare Workers (Static Assets) | Site hosting + `/api/assistant` worker | **Free tier** | Generous request allowance; static assets + SPA fallback config in `wrangler.jsonc` |
| Groq API | AI itinerary assistant only (never pricing math) | **Free tier** | Rate-limited; model `openai/gpt-oss-120b`; key lives only as a Worker secret |
| Leaflet + OpenStreetMap tiles | Destination/guide maps | **Free** (OSM tile usage policy; attribution shown) | Heavy tile use should respect OSM's tile policy; maps are lazy-loaded |
| React, Vite, Tailwind CSS, Framer Motion, lucide-react, react-router | Frontend stack | OSS, $0 | — |
| @supabase/supabase-js | DB/auth client | OSS, $0 | — |
| Fonts (Bricolage Grotesque, Fraunces via Fontsource) | Typography | OFL open fonts, self-hosted | — |
| Umami (cloud.umami.is) | Analytics — **built but OFF** | Free tier when enabled | Enable at launch only (`VITE_UMAMI_WEBSITE_ID`); not a launch blocker |
| GitHub (repo + Actions CI + keepalive) | Source, CI (lint/test/build), uptime ping | Free for public repos | Keepalive needs `SUPABASE_URL`/`SUPABASE_ANON_KEY` repo secrets |
| `embedded-postgres`, `pg` (local test only) | Staging harness in `docs/staging/` | Dev-only, not shipped | Not a runtime dependency |

## Explicitly not used

- No paid fare/hotel APIs, no scraping, no routing-API dependency (durations are
  admin-entered), no paid email/analytics/CRM, no paid fonts or stock media services.
- The price engine makes **zero external calls** beyond reading TripMate's own
  Supabase tables; the optimizer runs entirely in the browser.

## If a free-tier ceiling is ever approached

Documented escape hatches, in order: (1) prune inactive/old price rows and storage
objects, (2) move static images to the existing versioned `/images` hosting,
(3) only then consider paid tiers — none are required by the current design.
