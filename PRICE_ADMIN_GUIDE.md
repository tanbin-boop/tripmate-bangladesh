# TripMate — Price Admin Guide

**Where:** sign in as admin → sidebar **Prices** (`/admin/prices`). Admin role only;
the database enforces it too (RLS `is_admin()`), not just the hidden menu.

## The list

Each row shows the price, its route/destination, amount + unit, source, verification
status badge, and verification/expiry dates. Filter by destination, category, or
status (use **pending** to find community submissions awaiting review).

Status meanings: **verified** (trusted, used first) · **sample** (placeholder
fixture) · **pending** (submitted, not yet usable by planners) · **outdated**
(was verified, now demoted) · **rejected**. A row can also be **inactive**
(deactivated — hidden from planners but kept for history).

## Adding a real price

Click **Add price** and fill:

| Field | Guidance |
|---|---|
| Title | Human-readable, e.g. “AC bus, Dhaka → Bandarban (one way)” |
| Amount (BDT) | The fare itself, whole taka |
| Category / Subcategory | e.g. transport · bus; accommodation · hostel |
| Destination | The trip destination this price applies to |
| Origin | Route start city (transport only; leave “Anywhere / local” otherwise) |
| Unit | **per person** (one-way fare), **per person round trip**, **per room / night** (hotels — set People covered = beds), **per person / night**, **per person / day** (food/local), **per trip** (whole-vehicle hire), **per group** (covers N people) |
| People covered | Beds per room, or people included in a group price — the engine multiplies correctly from this |
| Provider | Operator/business name if specific |
| Source type | `official` (published fare chart), `admin_verified` (you checked it), `provider_quote`, `historical` (old record), `fixture` (placeholder — only for seeds) |
| Source name / reference | Where it came from: “BR fare chart 2025”, a document or URL reference — travellers see this |
| Typical hours / Comfort 1–5 | Optional; used only for optimizer ranking (duration, comfort) |
| Expires | Optional end date (e.g. seasonal fares); after it, the price drops to “estimated” |

Admin-added prices (non-fixture) are saved as **verified with you as verifier**.
Prefer setting a realistic `expires_at` on seasonal/excursion fares.

## Reviewing submissions

1. Filter **Status = pending**.
2. Check the source/evidence text the submitter provided.
3. **Verify** if the fare checks out (spot-check against the fare chart if unsure),
   or **Reject** if it doesn't. Editing the amount first is also fine.
4. Verified submissions immediately become usable by all planners, badged with the
   verification date. The submitter sees the new status on `/student-planner`.

## Maintaining prices over time

- **Mark outdated** when a fare change is announced but you haven't entered the new
  one yet — planners will show it as “may be outdated” instead of silently trusting it.
- **Deactivate** instead of deleting when a route/rate disappears (keeps history).
- Promoting a sample fixture: open **Edit**, change Source type + Source name to the
  real provenance and the correct amount, save, then **Verify** — or simply press
  Verify after correcting the amount/source. Fixtures with the sample badge should
  gradually disappear as real prices replace them.
- Freshness is automatic: transport prices go “stale” after 180 days without
  re-verification, everything else after 365 days — re-Verify to refresh the date.

## Suggested first entries (highest value)

1. Bus fares Dhaka → each destination (BRTC/private published charts).
2. Train fares Dhaka → Chattogram/Sylhet/Khulna/Rajshahi (BR published chart).
3. Launch fares Dhaka → Barishal/Khulna routes (BIWTC published list).
4. One verified hostel/guesthouse per destination (per-room-night, beds filled in).
