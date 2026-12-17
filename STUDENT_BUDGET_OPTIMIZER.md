# TripMate — Student Budget Optimizer

**Where:** `/student-planner` · **Core:** `src/lib/studentOptimizer.ts` (pure, deterministic,
tested) over the price engine in `src/lib/prices.ts`. No AI, no external APIs.

## Inputs

| Input | Required | Notes |
|---|---|---|
| Origin | ✅ | Existing origins vocabulary (Dhaka, Chattogram, Sylhet, Khulna, Barishal, Rajshahi) |
| Destination | ✅ | Existing destinations |
| Total group budget (BDT) | ✅ | Slider ৳1,000–200,000 |
| Travellers | ✅ | Stepper 1–12 |
| Trip duration (nights) | ✅ | Stepper 0–14; `days = nights + 1` |
| Emergency reserve % | optional | Default **10%**, slider 0–30% |
| Transport preference | optional | bus / train / launch subcategory filter (ignored if no matching record) |
| Stay preference | optional | hostel / guesthouse / hotel / resort filter (same fallback rule) |
| Activities toggle | optional | Default on |
| Guide | optional | One approved guide; priced from live `guide_services` |

## How a plan is built

1. **Reserve first.** `reserve = round(budget × pct)`, `usable = budget − reserve`.
   Example (verified in tests and on the live page): ৳8,000, 3 travellers, 10% →
   reserve ৳800, usable **৳7,200**. Only plans ≤ usable can rank.
2. **Price every line** with engine unit rules: transport one-way fares are doubled
   for the return leg (`per_person_round_trip` records count once); rooms =
   `ceil(travellers / people_covered) × nights`; food =
   `per_person_day × travellers × days`; guide = per-person × travellers or flat.
3. **Bounded search:** ≤6 transport × ≤6 stay × ≤8 activity subsets (≤288
   combinations; full powerset for ≤4 activity options, greedy subsets beyond that).
   Food/local/guide are fixed best-available lines. Combinations over the usable
   budget are rejected before scoring.
4. **Scoring** (min–max normalized across the feasible set):
   affordability **40%** (cheaper → higher), travel time **25%** (inverse round-trip
   hours; missing duration → neutral 0.5, flagged), comfort **20%** (admin-set
   1–5 levels / 5; missing → neutral), activities/value **15%** (included paid
   activities relative to the richest feasible plan). Deterministic tie-breaks
   (score → total → titles). The fastest option does **not** win automatically —
   in tests a cheap slow bus correctly outranks a fast pricier train.
5. **Output:** best plan + up to two diverse alternatives (different transport or
   stay), each with category breakdown, per-line trust tier + source + verification
   date, group total, per-person cost, reserve, remaining budget, and a rank reason.

## When nothing fits (honest infeasibility)

Three distinct outcomes, never a fabricated plan:

- `invalid-budget` — total ≤ 0.
- `missing-data` — a required category (transport/stay/food/local) has no usable
  price; the missing categories are named.
- `over-budget` — data exists but the cheapest required combination exceeds the
  usable budget. The result includes the **minimum supported budget**
  (`ceil(minRequired / (1 − reservePct))`, only when data suffices) and concrete
  levers (fewer nights, cheapest stay, drop activities, raise budget).

Live example (fixture prices): Dhaka → Cox's Bazar, 3 travellers, 2 nights at
৳8,000 correctly reports infeasible with a ৳33,167 minimum supported budget.

## Saving a plan

Logged-in users save any shown plan as a real trip: lines map to `budget_items`
categories (local transport rides under `activities`, guide under `guide`), and
`trips.budget` stores the exact line sum — the same invariant as planner-saved
trips. Guide *bookings* remain separately priced server-side at booking time.

## Known limitations

- Suggestion/rank-reason sentences from the core are English-only (surrounding UI is
  fully EN/BN); needs message codes in a follow-up.
- With affordability weighted 40%, paid activities typically join a plan only when
  the feasible spread is narrow — by design of the brief's weights.
- One guide at a time; guide permissions/limits (min/max people) come from the
  guide's service data.
- Seasonal pricing and travel-date effects are not modelled; expiry/freshness tiers
  are the only time dimension.
