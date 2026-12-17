# TripMate — Real-Price System

**Status:** implemented in phases 1–7 (2026-12-17). One price table, one deterministic
engine, three consumer surfaces. No paid APIs; no live availability is ever claimed.

## Overview

```
price_records (Supabase) ──► src/lib/prices.ts (tiers + unit costing)
guide_services (existing) ─► guide adapter inside the same engine
                                   │
              ┌────────────────────┼──────────────────────┐
              ▼                    ▼                      ▼
      /student-planner    /budget-planner        Homepage TripSearch
      (optimizer)         (engine-first,         (engine lines,
                           legacy fallback)       legacy fallback)
```

- **Reference prices** live in `price_records` (`supabase/prices.sql`): every row has a
  category, destination (and origin for routes), provider, BDT amount, a **unit**
  (`per_person`, `per_person_round_trip`, `per_room_night`, `per_person_night`,
  `per_person_day`, `per_trip`, `per_group`), `people_covered`, provenance
  (`source_type`, `source_name`, `source_ref`), verification state + verifier + dates,
  expiry, and active flag. Guide prices are **not** duplicated — the engine reads the
  existing `guide_services` table through an adapter.
- **Trust tiers** are derived by `tierOf()` in `src/lib/prices.ts`:
  `verified` (recently checked; 180-day freshness for transport, 365 for the rest) →
  `stale` (verified but old / marked outdated / no verification date) →
  `estimated` (historical or expired) → `sample` (fixtures). Pending/rejected/inactive
  rows are unusable. Every priced line carries its tier, source, and verification date.
- **Unit costing** (`lineCost`) encodes the multiplication rules once: rooms =
  `ceil(travellers / people_covered) × nights`, food per person-day × days
  (`days = nights + 1`), round-trip fares counted once, per-group ceilings, etc.
  Degenerate counts (0/negative/NaN) are floored instead of poisoning totals.
- **Sample vs. real:** the table was seeded with 45 fixtures derived from destination
  base prices, all `source_type='fixture'` / `verification_status='sample'`. They are
  publicly readable but always labelled **Sample price** in the UI. An admin promotes a
  row by verifying it in `/admin/prices` (verified status outranks fixture origin) —
  see `PRICE_ADMIN_GUIDE.md`.
- **Submissions:** signed-in users/guides propose prices on `/student-planner`;
  RLS forces `source_type='community'`, `verification_status='pending'`, submitter
  pinned to `auth.uid()` — invisible publicly until an admin verifies.

## Consumer surfaces

| Surface | Behaviour |
|---|---|
| `/student-planner` | Full optimizer (see `STUDENT_BUDGET_OPTIMIZER.md`) + price submission form |
| `/budget-planner` | Engine-first categories (`buildPlannerEstimate`): matching record wins per category (selected subcategory honoured), legacy multiplier math fills gaps; suggestions recomputed against displayed lines |
| Homepage search | `tripSearchLines`: engine lines with legacy base-fare fallback; preview total now equals the exact saved sum |
| Saved trips | Unchanged storage (`budget_items`); guide sync (`sync_guide_booking_budget`) still authoritative for guide money |

## Security model

RLS on `price_records`: public read limited to active verified/sample/outdated rows;
admins (`is_admin()`) manage all rows; authenticated users may only insert pending
community submissions and read their own. No service-role key anywhere; the engine is
client-side over public reads. Verified in the local harness (49 assertions) and by
live anon REST probes (45 fixture rows visible, pending hidden).

## Current data state (honest)

All 45 production rows are **sample fixtures** — no real fares have been entered yet.
Until an admin verifies prices (starting with bus/train fares from published charts),
planners will label lines Sample/Estimated. That is intentional: the system works, the
data matures through `/admin/prices`. See `PRICE_DATA_SOURCES.md` for where real
prices can come from at zero cost.

## Limitations

- Optimizer suggestion/rank-reason sentences from the core are English-only (UI chrome
  is fully EN/BN); localization codes are a follow-up.
- The homepage fixed-budget widget still shows illustrative proportions (no route
  context); it is labelled sample-only.
- Prices are reference fares, never live availability.
