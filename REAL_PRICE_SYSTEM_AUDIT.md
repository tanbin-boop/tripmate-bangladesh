# TripMate — Real-Price System Audit (Phase 0)

**Date:** 2026-12-17 · **Status:** Phase 0 complete — no source files, migrations, or production data were modified. Awaiting architecture approval before any implementation.

## 1. Current implementation assessment

### Budget estimation today (three separate mechanisms)

| Mechanism | Where | Math | Output |
|---|---|---|---|
| `estimateBudget()` | `src/lib/budget.ts` | Per-category multipliers on 3 destination price fields (`transportFromDhaka`, `perPersonPerNight`, `startingFrom`), each round-to-50, +5% reserve | 6 category lines, total, perPerson, perDay (full planner page `/budget-planner`) |
| Homepage planner draft | `src/components/TripSearch.tsx` | Simpler inline formula (no style multipliers, no reserve, 18%-of-stay local) | `TripDraft` saved via `createTrip()` |
| Homepage fixed-budget widget | `src/components/BudgetPlanner.tsx` | Hardcoded proportions (Σ=9,500) scaled to slider budget 3,000–30,000 | Display-only allocation + hand-off link |

Budget audit (`BUDGET_SYSTEM_AUDIT.md`, same day) found and fixed: saved-trip headline≠lines rounding, degenerate-input poisoning, English-only saved labels, mixed currency grouping. Baseline is sound but **the three mechanisms disagree with each other** — the same trip quotes differently on the homepage vs. the planner page.

### Prices in the system today

- `destinations` table + `src/data/destinations.ts`: three price-ish fields per destination — `starting_from`, `per_person_per_night`, `transport_from_dhaka` — admin-editable in `/admin/content` (optional fields, `toNumberOrNull`), NULL → 0 in the client mapper (`src/lib/destinations.ts:67-69`).
- `guide_services`: real user-entered prices (`price_bdt`, 5 pricing types, group limits) — the only genuinely "real" prices in the product, already server-enforced at booking time.
- `budget_items`: per-trip estimated lines (categories `transport/accommodation/food/activities/shopping/other/guide`), written only by `createTrip` and the guide-booking sync. No manual editing UI.
- Student functionality: **none** (the `budget` style preset is the de-facto student profile; zero "student" strings in `src/`).
- Admin: full portal exists (`/admin/*`: users, guide queue, content CRUD incl. destination prices, bookings, trips, reports, activity audit). Permissions: `user_roles` + RLS + `is_admin()` (SQL order matters — finding F1 in `PRODUCTION_READINESS_REPORT.md`).
- Maps: Leaflet/OSM lazy cards; `destinationCoords.ts` has lat/lng for 9 destinations, **no origin coordinates, no durations**.
- i18n: zero-dependency dictionaries (717 EN keys / 716 BN), `t()` + domain helpers (`budgetCategoryText`, `travelStyleText`, …), localStorage persistence. Every budget surface is translated except saved-trip line labels (fixed in the budget audit) and personalized guide labels.
- Tests: 115 unit tests / 20 files (`budget`, `trips`, `bookings`, `i18n`, `guideServices`, …) + 37-assertion local SQL harness (`docs/staging/harness.mjs`). No component/E2E tests.

## 2. Reusable components (build on these, don't reinvent)

| Asset | Reuse for |
|---|---|
| `estimateBudget` category shape + `roundTo50` discipline | Engine output format (categories, perPerson, perDay) |
| `stylePresets` / `detectStyle` | Comfort tiers in the optimizer's preference inputs |
| `getBudgetSuggestions` (re-estimate-and-compare) | Optimizer's "cheaper alternative" hints |
| `tripBudgetAmounts()` + `createTrip()` save path | Saving an optimizer plan (extend line set, keep Σ invariant) |
| `formatBdt()` / `taka()` (standardized `en-US` this audit) | All money rendering |
| `Stepper` pattern (`BudgetPlannerPage`), slider patterns | Student planner inputs |
| `budgetCategoryText`, `travelStyleText`, tier-label helpers pattern | Price-source badge labels (new `price.*` keys) |
| `destinations` + `origins` vocabularies (6 origins, 9+ destinations, slugs) | Price record origin/destination keys — no new taxonomy |
| `destinationCoords` | Travel-time fallback scoring (haversine), map context on plan cards |
| Admin content CRUD patterns (`AdminContentPage`: form state, `toNumberOrNull`, audit) | Price admin UI |
| `guide_services` | Guide-category prices **read directly** by the engine via an adapter — no duplication into price records |
| Local SQL harness (`docs/staging/harness.mjs`) | Migration/RLS verification without touching production |

## 3. Duplicate calculation logic to consolidate

1. **Homepage `TripSearch` inline math** vs. `estimateBudget` multipliers — two engines, different quotes. The new price engine must become the *single* calculator; both surfaces migrate onto it (Phase 6 of the architecture plan), never a fourth engine.
2. **Homepage widget proportions** — a third, hardcoded allocator. Superseded by the optimizer/planner on the price engine; widget can later render engine output for a sample route or be retired.
3. **`bookingTotal()`** (client mirror of the SQL guide formula) — keep (display only), but the engine's guide adapter uses the same inputs so the numbers can't drift apart conceptually.
4. **Destination price fields** (`starting_from` etc.) vs. new `price_records` — seed fixtures *from* these values, then they become legacy display inputs only. One source of truth going forward: `price_records` (+ `guide_services` for guides).

## 4. Database: what supports the new system, what's missing

**Supports it:** `destinations` (slug PK referenced by trips), `trips`/`budget_items` (line storage with category check already including all needed categories), `guide_services` (real prices), `user_roles`/`is_admin()` (admin gating), RLS conventions (owner-scoped, `security definer` RPCs only where needed), split-migration convention (`supabase/migrations/guides_admin/00–15` mirrors canonical SQL), idempotent SQL style.

**Missing (proposed in `STUDENT_BUDGET_ARCHITECTURE.md`):**
- `price_records` — the unified price table (reference data, distinct from per-trip `budget_items`).
- Indexes: `(destination_slug, category, is_active)`, `(origin, destination_slug)`.
- Seed migration: sample fixtures derived from current destination price fields, labelled `source_type='fixture'` (clearly distinguishable from verified prices, per constraints).
- `updated_at` trigger reuse (`set_updated_at()` already exists).
- Nothing else: submissions (Phase 7) fit the same table (`verification_status='pending'` + `submitted_by`); no separate submissions table needed initially.

## 5. Conflicts & risks with existing features

| Risk | Detail | Mitigation in architecture |
|---|---|---|
| Dual-source destination prices | Admin edits `destinations` price fields today; new system reads `price_records` | Seed fixtures from legacy fields; admin UI moves price editing to the price admin; legacy fields frozen (kept for compat, no longer read by engine) |
| Two engines during transition | Standard planner must keep working while engine rolls out | Engine ships behind the new student page first; planner/homepage migrate after, with the old functions becoming thin adapters (no behavior change until cutover is tested) |
| Category vocabulary mismatch | Planner ids (`stay`, `local`) ≠ DB ids (`accommodation`, …) ≠ new price categories | Engine emits its own category ids; a single mapping table converts to `budget_items` categories at save time (already proven necessary by `budgetItemText`) |
| Saved-trip consistency | `trips.budget = Σ lines` invariant (fixed this audit) must hold for optimizer-saved trips too | Saver writes lines first, total = Σ lines — same rule as `createTrip` |
| Honesty regression | Sample fixtures could be mistaken for real prices | Fixtures carry `source_type='fixture'` in the same table; engine tiers every line and the UI badges it — never silently upgraded |
| Data sparsity | 9 destinations, 6 origins, few prices → optimizer will often say "no feasible plan" or "estimated" | That's correct behavior (never fabricate); infeasible output includes minimum supported budget + concrete reduction suggestions |
| Scoring inputs absent | No durations/comfort ratings exist today | Admin-entered `typical_hours`/`comfort_level` on transport/stay records; missing → neutral score + "estimated" flag, never invented |

## 6. Security & RLS requirements

- **Public read:** anon+authenticated may read `price_records` where `is_active` and (`verification_status='verified'` OR `source_type='fixture'`) — fixtures are public but labelled; `pending`/`rejected`/inactive rows are admin-only. Expired verified rows stay readable but the engine tiers them down (RLS can't express freshness; engine logic does).
- **Admin write:** all mutations through `is_admin()`-gated policies (same pattern as destinations today); audit via existing `log_admin_action` where the UI follows suit.
- **Community submissions (later phase):** authenticated insert with `verification_status='pending'`, `submitted_by = auth.uid()`, forced `source_type='community'`; cannot self-verify (update policy admin-only). RLS `WITH CHECK` enforces this in the database, not the client — same discipline as `create_guide_booking`.
- **No service-role key anywhere;** engine is client-side deterministic TS over public reads (mirrors how destinations already load). No Worker changes needed for pricing.
- **Price integrity:** optimizer output is an *estimate plan*, never a charge — actual guide bookings still price server-side from `guide_services`. Saving a plan writes estimates only, labelled as such (existing sample-note pattern).

## 7. Performance assessment

Reference data is tiny (hundreds–low thousands of rows). One indexed query per origin+destination pair replaces today's static imports; Supabase free tier (500 MB DB, pooled connections) is more than sufficient. Optimizer search is bounded client-side (beam/capped enumeration, §architecture) — no server compute, no Worker load. Map tiles already lazy-load. No performance concern; the main cost is first-load of the price set for a route (single REST call, cacheable by React state for the session).

## 8. Zero-cost feasibility

| Need | Free path |
|---|---|
| Database/hosting | Supabase Free + Cloudflare Workers Free (existing) |
| Calculation | Pure TypeScript in browser — $0, no AI/API calls (per rules, AI never computes prices) |
| Distances/times | Existing OSM/Leaflet + admin-entered durations; optional haversine fallback from existing coords (no external call) |
| Real fares | **Admin-entered from published official fare charts** (BR/BRTC/BIWTC publish fare tables) — the realistic zero-cost "official published price" source; no scraping, no paid APIs |
| Live availability | **Not claimed anywhere** — no free authorized source exists for BD transport/hotel availability; engine prices are reference fares, labelled with verification dates |

Verdict: **feasible at zero cost** with admin-managed prices as the primary source, exactly as the brief's fallback prescribes. External-provider investigation (Phase 6) is documentation work; any source requiring payment, a card, or violating terms is excluded by design.

## 9. Summary judgment

The codebase is unusually well-prepared for this: one canonical save path, one money formatter, mature admin/RLS patterns, a tested estimation core, and (as of today's audits) fixed rounding/localization defects. The work is additive — one new reference-data table, one deterministic engine, one optimizer, one admin page, one planner page — with the three legacy calculators retired behind adapters. Companions: `STUDENT_BUDGET_ARCHITECTURE.md` (the proposal), `BUDGET_SYSTEM_AUDIT.md` (today's defect-level audit), `PRODUCTION_READINESS_REPORT.md` (production state).

**Stopping here per Phase 0 instructions — no implementation until approval.**
