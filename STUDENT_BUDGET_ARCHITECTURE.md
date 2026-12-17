# TripMate — Student Budget Optimizer Architecture (Phase 0 proposal)

**Date:** 2026-12-17 · **Status:** proposal only — awaiting approval. No migrations or code were written in Phase 0.

## 1. Principles

1. **One engine.** A single deterministic TypeScript pricing engine replaces the three current calculators (homepage draft math, `estimateBudget` multipliers, widget proportions) behind adapters, so quotes stop disagreeing.
2. **Reference prices, not trip lines.** `price_records` holds reusable market prices; `budget_items` keeps holding per-trip estimates. Sample fixtures and verified prices live in the *same* table, distinguished by `source_type`/`verification_status`.
3. **Never fabricate.** Missing data → the plan says so, or no plan. The engine has no invented defaults at plan time (multiplier fallbacks are a migration-period adapter only, and labelled `estimated`).
4. **No AI in pricing.** Pure arithmetic + bounded search. (The Groq assistant remains itinerary-text only.)
5. **Zero cost.** Client-side engine over Supabase free tier; no new services, no paid APIs.

## 2. Proposed database schema (Phase 1 — not yet applied)

One new table following existing conventions (uuid PK, `set_updated_at` trigger, check-constraint vocabularies, RLS-on-everything):

```sql
create table public.price_records (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in (
    'transport','accommodation','food','local_transport',
    'attractions','activities','guide_service','other')),
  subcategory text,                       -- bus|train|launch|ferry|hostel|guesthouse|hotel|resort|...
  origin text,                            -- existing origins vocabulary; null = destination-local price
  destination_slug text references public.destinations(slug) on delete set null,
  provider_name text,                     -- e.g. operator/business; null = generic market price
  title text not null,                    -- e.g. 'AC bus, Dhaka → Cox''s Bazar (one way)'
  amount_bdt integer not null check (amount_bdt >= 0),
  unit text not null check (unit in (
    'per_person','per_person_round_trip','per_room_night',
    'per_person_day','per_trip','per_group')),
  people_covered integer not null default 1 check (people_covered > 0),
  typical_hours numeric,                  -- transport duration (scoring input; admin-entered)
  comfort_level integer check (comfort_level between 1 and 5),
  source_type text not null check (source_type in (
    'fixture','admin_verified','official','provider_quote','community','historical')),
  source_name text,                       -- 'Admin verified 2026-11', 'BR fare chart 2024', ...
  source_ref text,                        -- URL or document reference (display only)
  verification_status text not null default 'pending' check (verification_status in (
    'sample','pending','verified','rejected','outdated')),
  submitted_by uuid references auth.users(id) on delete set null,
  verified_by uuid references auth.users(id) on delete set null,
  last_verified_at timestamptz,
  expires_at date,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- indexes: (destination_slug, category, is_active), (origin, destination_slug, category)
-- RLS: public read (active AND (verified OR fixture)); admin all; authenticated insert-pending (Phase 7)
```

Guide prices are **not** duplicated here: the engine's `guide_service` category is served by an adapter over the existing `guide_services` table (real, admin/guide-managed already). `price_records.guide_service` rows remain possible for non-guide portals (boatmen, drivers) entered by admins.

**Unit semantics (the "don't multiply wrong" contract):**

| Unit | Plan cost |
|---|---|
| `per_person` | `amount × travellers` (transport records are one-way → outbound + return applied by the optimizer; `per_person_round_trip` covers both legs in one record) |
| `per_room_night` | `amount × ceil(travellers / people_covered) × nights` (rooms × nights; `people_covered` = beds per room — the student-critical case) |
| `per_person_day` | `amount × travellers × days` (food, local per-day) |
| `per_trip` | `amount × 1` (charter/group-priced item) |
| `per_group` | `amount × ceil(travellers / people_covered)` |

## 3. Price tiers (engine-derived, displayed on every line)

| Tier | Condition | UI label |
|---|---|---|
| `verified` | `source_type ∈ {admin_verified, official, provider_quote}` AND `verification_status='verified'` AND not expired AND within freshness window | Verified price · *verified date* |
| `stale` | verified tier but past freshness window (default 180 days transport / 365 days stay&food — one configurable map) | Verified price · may be outdated |
| `estimated` | `historical` source, expired verified, or legacy-multiplier fallback during migration | Estimated price |
| `sample` | `source_type='fixture'` or `verification_status='sample'` | Sample price |
| `missing` | no applicable record | Price unavailable — plan flags the gap |

Tier precedence for picking a record: verified > stale > estimated(historical) > sample; within a tier, cheapest first for optimizer candidates (more expensive alternatives retained for scoring variety). Every returned line carries `{ tier, sourceName, lastVerifiedAt }`. Sample prices are never silently upgraded.

## 4. Calculation engine (`src/lib/prices.ts`, new)

Deterministic pipeline, no I/O beyond one Supabase query (origin+destination filtered):

1. **Fetch** active records for `(origin, destination_slug)` (+ destination-local rows where `origin is null`), plus guide adapter rows.
2. **Filter** by category/subcategory preferences, dates (`expires_at ≥ today` preferred, never silently dropped without tiering down), and unit applicability.
3. **Tier** each record per §3.
4. **Cost** each record for the given `(travellers, nights, days)` via the unit table in §2. `days = nights + 1` (existing convention).
5. **Missing-data report**: categories with no record at any tier are returned as gaps. Optional categories (activities, guide) may be empty without failing the plan; required ones (transport out/back, stay, food, local) gate feasibility.
6. **Output**: candidate options per category with `{record, lineCost, perPerson, tier, freshness}` + gaps list. Pure functions alongside (unit-cost math) for testability.

The standard planner (`/budget-planner`) migrates onto this engine in a later phase: inputs map to "best available record per category at preferred comfort", falling back to today's multiplier math explicitly tiered `estimated` — preserving current behavior while data is seeded.

## 5. Student optimizer (`src/lib/studentOptimizer.ts`, new)

**Inputs:** origin, destination, total group budget (BDT), travellers, nights; optional dates, transport preference, stay preference, comfort (reuse `stylePresets` tiers), activity interest, reserve % (default **10%**, configurable 0–30%).

**Budget math (per brief):** `reserve = round(total × pct)`; `usable = total − reserve`. Example: ৳8,000 / 3 travellers / 10% → reserve ৳800 → usable ৳7,200; every candidate plan must cost ≤ usable.

**Plan composition:** outbound transport + return transport (same one-way record applied twice, or a `per_person_round_trip` record once) + accommodation + food (`per_person_day × travellers × days`) + local transport + chosen activities subset + optional guide. Each line priced by §2 unit rules.

**Bounded search (no exhaustive blow-up):**
- Per category keep ≤ 6 cheapest distinct options per tier (verified-first ordering preserved for ranking).
- Transport round-trip options ≤ 6; stay options ≤ 6; activity subsets: greedy by value density (cost vs. admin `comfort_level`/activity count), keep top ≤ 8 subsets (including empty set).
- Enumerate ≤ 6×6×8 = 288 combos, prune by usable budget, score survivors. If data grows past caps, beam-width 50 by partial score. Fully deterministic (stable sort keys: score desc, then total asc, then ids).

**Scoring (normalized min–max across feasible set, weights per brief):**

| Dimension | Weight | Definition |
|---|---|---|
| Affordability | 40% | `1 − (cost − minCost)/(maxCost − minCost)` over feasible plans (degenerate range → 1.0) |
| Travel-time suitability | 25% | inverse normalized round-trip `typical_hours`; missing duration → neutral 0.5 + `estimated` flag |
| Comfort | 20% | mean of record `comfort_level/5` (missing → neutral 0.5) |
| Activities & destination value | 15% | included paid activities count (cap-normalized) + presence of destination highlights |

Fastest route ≠ best plan is inherent: time is only 25% and cost feasibility/score dominates — a slower bus plan routinely outranks a flight. Output includes a one-line `rankReason` (e.g. "Cheapest feasible plan; bus adds ~3h vs train but saves ৳2,400 for the guide fund") generated deterministically from the winning plan's deltas.

**Returned plan:** ranked alternatives (best + up to 2 diverse runners-up differing in transport or stay), category breakdown with tier badges + verification dates, totals (group, per-person), reserve, remaining usable budget, gaps/warnings, rank reason.

**Infeasible case:** compute the minimum feasible cost from cheapest *required* lines (no activities/guide); report `minimumSupportedBudget = ceil(minCost / (1 − reservePct))` when data exists, plus concrete levers with recomputed numbers: −1 night, cheaper stay tier, bus instead of train/launch, drop optional activities. If required prices are missing entirely, say which data is missing instead of a number — never fabricate a route or fare.

**Save flow:** chosen plan → existing `createTrip` path extended to write the plan's real lines (map engine categories → `budget_items` categories; `trips.budget = Σ lines`, the invariant fixed in the budget audit). Estimates remain labelled sample/estimated where tiered so.

## 6. Frontend changes (later phases; design-consistent, no redesign)

- New route `/student-planner` reusing `Stepper`, slider, `taka`/`formatBdt`, category labels; new i18n keys `stu.*` / `price.tier*` in en+bn; plan cards with breakdown table, tier badges, freshness dates, gap warnings; compare view (3 plans); save button.
- `/budget-planner` and homepage widget: no visual change; engines swapped underneath in the migration phase.
- Admin: new `/admin/prices` page (list/filter by destination+category, add/edit/deactivate, verify/reject pending, mark outdated, history via `updated_at`+audit log, source/verification dates visible). Client guards (`RequireRole`) + RLS backstop, per existing portal pattern.

## 7. Backend changes

- One migration: `price_records` table + indexes + RLS + grants; seed fixtures derived from current destination price fields (labelled `fixture`/`sample`, `last_verified_at` null) so the optimizer works day one without inventing data. Follows the split-migration convention if it grows.
- No Worker changes (engine is client-side). No new dependencies.
- Legacy destination price fields remain (compat) but stop feeding calculations once the engine cutover lands.

## 8. Testing strategy (per phase, gates: `npm test` + lint + build)

- **Engine:** unit tests for unit-cost math (per-person, per-room-night with `people_covered` rounding, round-trip, per-group ceilings), tier selection/fallback order, missing-data gaps, freshness windows, deterministic ordering.
- **Optimizer:** reserve math (brief's ৳8,000 example verbatim), budget-limit enforcement, scoring normalization + weights, ranking stability, beam/cap behavior with synthetic large option sets, infeasible reporting + minimum-supported-budget, 1 traveller / large group / 0-night / long-trip edges, transport-preference filtering.
- **Data/SQL:** local harness assertions (extend `docs/staging/harness.mjs` pattern) for RLS (anon read verified-only, pending invisible, non-admin write denied), check constraints, seed labelling.
- **i18n:** tier/stu keys coverage enforced by existing sweep test; bn labels for badges.
- **Regression:** existing 115 tests unchanged and green through every phase; saved-trip consistency via `tripBudgetAmounts` tests.

## 9. Implementation phases (each ends with tests/lint/build; approval between 0→1)

| Phase | Deliverable | Surface risk |
|---|---|---|
| 1 | Schema + seed fixtures + RLS (SQL only, harness-verified) | None (additive) |
| 2 | Engine (`prices.ts`) + unit tests; no UI yet | None (new code, unused) |
| 3 | Optimizer core (`studentOptimizer.ts`) + unit tests | None |
| 4 | Admin prices UI (`/admin/prices`) | Admin-only |
| 5 | Student planner UI (`/student-planner`) + save flow | New page only |
| 6 | Migrate standard planner + homepage onto engine (adapters; legacy multiplier fallback tiered `estimated`) | Behavior-touching — do last, with before/after test parity |
| 7 | Community submissions (same table, pending flow) | RLS-first, harness-proven |
| 8 | Price-source integrations research (`PRICE_DATA_SOURCES.md`); only zero-cost authorized sources, feeding `price_records` — never direct optimizer dependencies | Docs only unless a source qualifies |

## 10. Zero-cost feasibility, risks & limitations

- **Cost:** $0 marginal — Supabase Free holds reference data trivially; engine runs in-browser; no APIs called for pricing. Groq is *not* involved (deterministic-math rule).
- **Data reality:** BD transport/hotel fares have no free official live API; the honest zero-cost source is published fare charts entered/verified by admins (`official` tier). Live availability is never claimed.
- **Sparsity:** at launch most routes will tier `estimated`/`sample` — the UI must make that obvious, and the admin workflow (Phase 4) is what improves tiers over time.
- **Scoring subjectivity:** weights are configurable constants; `typical_hours`/`comfort_level` are admin-entered judgments — labelled as such, missing → neutral.
- **Transition risk:** two engines coexisting until Phase 6 — mitigated by shipping the student page first and keeping old surfaces byte-identical until cutover tests pass.
- **Free-tier ceilings:** egress/DB size are non-issues at this scale; if listings pass ~50 destinations, revisit search (already deferred in `DEVELOPMENT_STATUS.md`).

*End of Phase 0 proposal. No source files or migrations were changed; awaiting approval to start Phase 1 (schema).*
