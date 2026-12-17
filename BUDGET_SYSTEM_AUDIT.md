# TripMate Bangladesh — Budget System Audit

**Date:** 2026-12-17
**Scope:** every budget-related surface in the repo — `src/lib/budget.ts`, `src/lib/trips.ts`, `src/components/BudgetPlanner.tsx`, `src/components/TripSearch.tsx`, `src/pages/BudgetPlannerPage.tsx`, `src/pages/TripDetails.tsx`, `src/pages/Dashboard.tsx`, the `trips`/`budget_items` schema (`supabase/setup.sql`, `guides_admin.sql`), guide-booking price sync (proven in the local staging harness the same day), i18n budget labels, and `DEVELOPMENT_STATUS.md`.

Classifications: **Fully implemented and tested** · **Partially implemented** · **Missing** · **Broken** (found and fixed during this audit).

## 1. Feature inventory vs. the original concept

| # | Concept feature | Classification | Evidence |
|---|---|---|---|
| 1 | Standard trip budget estimation | **Fully implemented and tested** | `estimateBudget()` (`budget.ts:87`) with unit tests; saved-trip flow writes breakdown rows (`trips.ts`) |
| 2a | Fixed-budget trip planning | **Partially implemented** | Homepage widget fits any slider budget (proven ≤ budget, §4); full planner page compares estimate vs. target and offers saving tips, but has **no auto-fit** — applying every tip may still exceed the target |
| 2b | Student-budget planning | **Partially implemented** | The `budget` style preset (bus/hostel/local food/light activities, `budget.ts:47`) *is* the student profile, but nothing is labelled "student" anywhere in the UI |
| 3 | Dynamic budget recalculation | **Partially implemented** | Planner pages recalculate live on every input change ✅. Saved trips do **not** recalculate: editing dates/travellers/destination (`updateTrip`) and itinerary costs leave `trips.budget` + lines untouched (only guide-booking events resync, §5) |
| 4 | Per-person and group calculations | **Fully implemented and tested** | Linear scaling by travellers; `perPerson`/`perDay` derived and tested; steppers clamp 1–12 (homepage and planner page) |
| 5 | Estimated vs. actual spending | **Missing** | No actuals concept exists: there is no actual-spend field, rollup, or variance view anywhere (`grep actual/spent` = 0 feature hits). Substrate exists — `itinerary_items.cost` (validated ≥ 0) — but nothing connects it to budget lines |
| 6 | Integration with transport / accommodation / food / activities / guide bookings | **Fully implemented and tested** | Category lines everywhere; guide price server-computed and synced into trip budget (staging harness: accept → line appears with exact total; cancel → line removed) |

## 2. How budget values move (data-flow trace)

```
estimateBudget(input) ──────────────► BudgetPlannerPage (live preview, target compare, tips)
        │
TripSearch (homepage/planner) ──► TripDraft{transport, stay, local, total(÷50)}
        │                              │
        └──────────────► createTrip() ─┴─► trips.budget = Σ lines  (FIXED this audit, §6.1)
                                            budget_items ×4 rows   (transport/accommodation/food/activities)
Guide RPCs (SQL) ──────► create_guide_booking: agreed_price_bdt = f(service) server-side
                      └─► respond/cancel ─► sync_guide_booking_budget: upsert/delete 'guide' line,
                                            trips.budget := Σ(lines)
TripDetails ───────────► headline = trips.budget, lines = budget_items (localized this audit, §6.3)
Dashboard ─────────────► plannedSpend = Σ trips.budget where status ≠ cancelled
```

Notes: `budget_items` has exactly two writers — `createTrip` insert and the SQL guide sync. There is **no UI to edit budget lines manually** (amounts on a saved trip change only via guide bookings). `itinerary_items.cost` never feeds any total.

## 3. Formula verification

### `estimateBudget()` (full planner + suggestions engine)
| Line | Formula | Check |
|---|---|---|
| transport | `transportFromDhaka × {bus .7, train .9, flight 2.4} × travellers × {Dhaka 1, else 1.12}`, round50 | ✅ symmetric, tested (non-Dhaka > Dhaka) |
| stay | `perPersonPerNight × {hostel .6, guesthouse .85, hotel 1.15, resort 1.8} × nights × travellers`, round50 | ✅ |
| food | `perPersonPerNight × 0.35 × {local .7, mixed 1, comfort 1.5} × days × travellers`, round50 | ✅ |
| local / activities | `startingFrom × 0.12 / × 0.18×{light .6, balanced 1, full 1.5} × travellers`, round50 | ✅ |
| reserve | `5% × subtotal`, round50 | ✅ |
| total | Σ of the six rounded lines | ✅ **exact** (test asserts Σ categories = total) |
| perPerson / perDay | `round(total/travellers)`, `round(total/days)` | ✅ standard rounding (product may differ from total by ≤ travellers/2) |
| suggestions | re-estimate with each override; keep only `saving > 0`; sort desc; top 4 | ✅ a suggestion can never raise the total |

### Homepage `TripSearch` (separate, simpler formula)
`transport = transportFromDhaka × travellers × originFactor` · `stay = perPersonPerNight × nights × travellers` · `local = 18% × stay` · `total = round50(transport+stay+local)`. No style multipliers, no food split, no reserve. **The same trip/dates/group yields different quotes on the homepage vs. `/budget-planner`** (e.g. a flight+resort trip estimates far higher on the planner page). Both are labelled sample estimates (§7), so nothing is misrepresented — but there are two engines to maintain (§9, P3).

### Guide pricing (server-side, authoritative)
`per_person → price_bdt × travellers`, else flat `price_bdt` — computed inside `create_guide_booking` from the `guide_services` row; client `bookingTotal()` mirrors it for display only. ✅ (harness-verified at 3 and 2 travellers)

### Potential mismatch found & fixed
`createTrip` stored `draft.total` (homepage preview, rounded to 50) in `trips.budget` while the four saved lines summed to the unrounded value — headline vs. lines could differ by up to 25 BDT until the first guide sync silently "healed" it. Fixed (§6.1).

## 4. Fixed-budget planner — does it stay within budget?

**Homepage widget** (`BudgetPlanner.tsx`, slider 3,000–30,000 step 500): base rows sum to 9,500 (= 95% of the 10,000 reference), each row = `round50(base × budget/10000)`, so `total ≤ 0.95·budget + 6×25 = 0.95·budget + 150 ≤ budget` for every slider value ≥ 3,000 — **always within budget**, `remaining ≥ 0` guaranteed. ✅ (proof by construction; the logic is inline in the component, so this is verified by arithmetic, not a unit test)

**Full planner page** (`/budget-planner`): `withinBudget = targetBudget − estimate.total ≥ 0` computed from the *actual* estimate (no scaled-to-fit theatre), with a Fits/Over badge and one-click saving suggestions. It guides toward the target but does not auto-fit allocations to it → **Partially implemented** (§1.2a).

## 5. Synchronization, cancellation, deletion

| Behavior | Result |
|---|---|
| Guide accepts → budget line | ✅ `sync_guide_booking_budget` upserts `category='guide'` line (label `Guide: <service>`) and sets `trips.budget := Σ lines` (staging harness) |
| Guide declines / booking cancelled (either side) | ✅ Line deleted, total recomputed (harness) |
| Pending booking | ✅ Never touches the budget (sync only acts on accepted/confirmed/completed) |
| Trip deletion | ✅ FK cascade removes `budget_items` + `itinerary_items`; `guide_bookings.trip_id` sets NULL so later syncs safely no-op |
| Duplicate save detection | ✅ `createTrip` returns the existing trip instead of double-charging lines |
| Itinerary add/edit/move/delete | ⚠️ Costs are per-activity data only; **no effect on any budget total** (by current design) |
| Trip edit (dates/travellers/destination) | ⚠️ No recalculation (see §1.3) |
| Dashboard "Planned spend" | ⚠️ Sums `trips.budget` for `status ≠ cancelled` — includes **completed** trips under a "planned" label (observation, not fixed: intent unclear) |

## 6. Defects found and fixed in this audit (with tests)

1. **Headline ≠ sum of lines on saved trips** (round-50 mismatch above). Extracted pure `tripBudgetAmounts()` in `trips.ts`; `createTrip` now stores `Σ lines` as `trips.budget`. Tests: accommodation+food ≡ stay for odd values; rows sum to transport+stay+local.
2. **Domain function poisoned by degenerate inputs.** `estimateBudget` had no guards: `travellers: 0` → `perPerson = Infinity`, `nights: NaN` → all-NaN amounts. UI steppers clamp today, but the exported function now floors travellers ≥ 1 / nights ≥ 0 (NaN-safe). Tests added for 0/negative/NaN travellers and 0/negative/NaN nights.
3. **Saved-trip budget lines always English**, even in Bengali mode (stored labels rendered verbatim in `TripDetails`, 3 sites incl. share text). Added `budgetItemText()` (`language.ts`) + `cat.localActivities` key (en/bn); guide lines keep their personalized `Guide: …` label. Tests added.
4. **Currency grouping inconsistency:** 4 sites used `en-IN` (lakh grouping, e.g. ৳1,00,000) while the canonical `formatBdt` and 9 other sites use `en-US` (৳100,000) — the same amount rendered differently per page. Standardized the 4 sites to `en-US`.

Test count: 109 → **115**, all passing; lint clean; build passes. No working calculation was rewritten — fix 1 changes only *which* number is stored (the exact sum), fix 2 only floors degenerate inputs that previously produced Infinity/NaN.

## 7. Hardcoded prices & honest labelling

- All amounts derive from **sample data**: static `src/data/destinations.ts` price fields, style multipliers in `budget.ts`, homepage widget proportions. Nothing is labelled a live price: planner footnote reads *"Illustrative sample prices, not a live quote"* (`bp2.footNote`, both languages); saved trips carry `notes = 'Sample estimate…'` and TripDetails shows *"Sample estimate — no live availability checked"* (`trip.sampleNote`). ✅
- Guide-service prices are real user-entered data (the only true prices in the system) and are charged exactly as entered, server-side. ✅
- **Latent edge:** DB destinations with NULL price columns map to `0` (`destinations.ts:67-69`), which would render a ৳0 estimate on pages fed by DB data. The planner page currently reads static data (all priced), so unreachable today; admin content form should require prices (§9, P5). No fallback constants were invented — a fabricated price would be worse than an honest zero.

## 8. Currency formatting & EN/BN labels

- `formatBdt()` (canonical): rounds, NaN→0 guard, `৳` + `en-US` grouping. Ad-hoc `taka()` helpers match it. One inconsistency (en-IN) fixed per §6.4. Amounts: guide prices are integer BDT end-to-end; estimates are whole taka (round50). Bengali mode deliberately keeps Western digits (project i18n decision).
- Labels: categories `cat.transport/stay/food/local/activities/reserve` on the planner; saved-trip lines now via `budgetItemText` (transport/accommodation/food/activities localized; guide lines personalized). Style names via `style.*` + `travelStyleText`. BN coverage is test-enforced (every EN key except `nav.login` has BN; new `cat.localActivities` added to both). Remaining English-on-Bengali budget surface: guide line labels (`Guide: <service title>`) — service titles are user content, acceptable.

## 9. Prioritized implementation plan for missing functionality

| Pri | Item | Why / scope |
|---|---|---|
| P1 | **Estimated vs. actual spending** (feature 5, currently Missing) | Biggest concept gap. Minimal v1: trip-level actuals = Σ `itinerary_items.cost` (+ guide lines already actual-committed) vs. estimated total, shown as variance on TripDetails. Category-level actuals need a category on itinerary items (schema + UI). Design decision needed first |
| P2 | **Recalculate estimate on saved-trip edits** (feature 3 gap) | Trip edit panel exists; hook a recalculation (reuse whichever engine wins P3) to rewrite the 4 planner lines + total transactionally when dates/travellers/destination change |
| P3 | **Unify the two estimation engines** | Homepage `TripSearch` formula vs. `estimateBudget` multipliers give different quotes for the same trip. Make `estimateBudget` canonical and have the homepage draft call it (keep its simpler UI). Removes a whole class of "why did the price change?" confusion |
| P4 | **Fixed-budget auto-fit + explicit Student preset** (feature 2 completion) | Planner page: when over target, offer a one-click scaled allocation that fits (proportions from the current estimate, like the homepage widget but estimate-based). Rename/label the `budget` preset "Student/Budget" in UI copy only — no engine change |
| P5 | **Destination price completeness** | Require the three price fields in Admin → Content (or block publish at 0) so no surface can show a ৳0 estimate; consider per-day food defaults for new destinations |
| P6 | **Dashboard "Planned spend" semantics** | Either exclude `completed` trips or rename the card (e.g. "Trip budgets"). One-line change once intent is confirmed |

*End of audit. No production data was modified; the four fixes in §6 are the only code changes, each covered by new tests.*
