# TripMate — Price Data Sources (zero-cost investigation)

**Rule applied throughout:** no paid APIs, no cards, no scraping, no invented
availability. Anything requiring payment or violating a publisher's terms is out.
External providers, if ever added, must write into `price_records` — the optimizer
never calls them directly.

## Per-category assessment

| Category | Candidate source | Type | Free? | Live availability? | Verdict |
|---|---|---|---|---|---|
| Bus (BRTC + private intercity) | Published fare charts (BRTC / operator notices); counter receipts photographed by guides/travellers | Official published / community submission | ✅ Free (public documents) | ❌ No | **Admin-entered as `official`/`admin_verified`** from published charts; community fares flow through pending review |
| Train (Bangladesh Railway) | Published fare tables (railway.gov.bd); e-ticket portal is a commercial operator with no public free API | Official published | ✅ Free (public documents) | ❌ No | **Admin-entered `official` prices** from the published chart; re-verify on chart republication (set `expires_at`) |
| Launch (BIWTC + private) | Published fare lists (biwta/biwtc sites; vessel notices) | Official published | ✅ Free | ❌ No | **Admin-entered `official`**; seasonal surcharges noted in `source_name` |
| Accommodation | Direct property confirmation (call/counter rate card); community submissions with receipts | Admin-verified / community | ✅ Free | ❌ No | **Admin-verified per property**, `per_room_night` with beds in `people_covered`; no OTA scraping (terms forbid it) |
| Food / local transport | Field-collected norms (e.g. rickshaw/CNG day rates), community submissions | Community → admin-verified | ✅ Free | ❌ No | `per_person_day` norms per destination; elderly data decays to `stale` tier automatically |
| Attractions | Authority-published entry fees (forest dept., museums, landmarks) | Official published | ✅ Free | ❌ No (fees only) | **Admin-entered `official`**, small records, long freshness window is fine |
| Guide services | Existing `guide_services` table (guides enter their own prices; bookings charge them server-side) | Native | ✅ Already live | priced, not "availability" | Engine adapter reads these directly — no duplicate records |
| Distances / travel time | OpenStreetMap (already used for maps, ODbL attribution); admin-entered `typical_hours` | Open data | ✅ Free for map display; public routing demo servers are **not** for production traffic | n/a | Durations are admin-entered per route record; missing → neutral score. No routing API dependency |

## What was ruled out (and why)

- **Commercial bus/train/hotel aggregator APIs** — paid or card-gated, and their
  terms typically prohibit redistribution; violates the zero-cost constraint.
- **Scraping operator/OTA websites** — prohibited by this project's rules and most
  sites' terms; also brittle. Explicitly not done.
- **OSRM public demo / other free routing endpoints for scoring** — usage policies
  restrict production/commercial use; admin-entered typical hours replace them.
- **Crowd datasets on GitHub etc.** — unverified provenance/licensing; would enter
  only as `historical`/`estimated` at best, so not worth the trust cost today.

## Operating model going forward

1. Admin enters published fares into `/admin/prices` with `source_type='official'`
   (or `admin_verified` after a counter check), filling `source_name`/`source_ref`,
   `last_verified_at` is stamped on Verify, `expires_at` set for seasonal fares.
2. Community submissions arrive as `pending` and are promoted only by admin review.
3. Freshness tiers do the decay automatically: verified → stale (180d transport /
   365d other) → estimated on expiry; the UI always shows the tier + date.
4. If an authorized free feed ever appears (official open-data portal, etc.), it
   becomes a writer into `price_records` with `source_type='provider_quote'` —
   engine and UI unchanged.

**Bottom line:** at zero cost there is no live-fare API for Bangladeshi transport or
hotels. The honest system is admin-verified published prices + moderated community
submissions, labelled by trust tier — which is what was built.
