# Content Management & Moderation — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship destination CRUD + review moderation (`/admin/content`), a reports inbox with guide actions (`/admin/reports`), traveller guide-reporting on public profiles, and a read-only activity log (`/admin/activity`) — zero new SQL.

**Architecture:** Two data libs (`src/lib/reports.ts`, `src/lib/content.ts`) over existing RLS; GuideDetails gains a report panel; three new portal pages follow existing admin patterns. Guide suspension reuses `setAccountStatus` from `src/lib/admin.ts`.

**Tech Stack:** React 19, TypeScript, Vite, Vitest, oxlint, Supabase JS. No new dependencies, no SQL changes.

**Spec:** `docs/superpowers/specs/2026-12-15-content-moderation-design.md`

## Global Constraints

- No SQL changes for the owner to run; reuse existing admin/report RLS policies.
- Report insert: `target_type='guide'`, `target_id` = guide profile id, `reporter_id = auth.uid()`, `status='open'`.
- Reason stored as a code in `reports.reason`: `unsafe_behavior | misleading_listing | harassment | overcharging | no_show | other`.
- Guide suspend must go through `setAccountStatus` (self-suspend guard in data layer); hide/show via `guide_profiles.is_hidden`. Audit rows best-effort.
- Report button hidden on own profile; signed-out click opens auth modal (`openAuth('signup')`, `SaveDestinationButton` pattern).
- `npm run lint`, `npm test`, `npm run build` must pass at the end.

## Review Focus

- Unknown reason code falls back to "Other" in `reportReasonLabel` (never blank) — pinned by Task 1 tests.
- `filterReportsByStatus('all')` returns everything; a status filters exactly — pinned by Task 1 tests.
- `slugify` handles spaces/punctuation/empty input deterministically — pinned by Task 2 tests.
- Destination validation rejects missing name/slug/category and negative prices — pinned by Task 2 tests.
- Self-report hidden + signed-out auth modal — Task 3 manual check on GuideDetails.
- Hidden review disappears publicly: public `fetchGuideReviews` already filters `status='published'` (verified in `guides_admin.sql` view/policy); manual check in Task 4.

---

### Task 1: Reports data layer

**Files:**
- Create: `src/lib/reports.ts`
- Test: `src/lib/reports.test.ts`

**Interfaces:**
- Produces:
  - `REPORT_REASONS: Array<{ code: ReportReasonCode; label: string }>`, `type ReportReasonCode`.
  - Pure: `reportReasonLabel(code: string): string`, `filterReportsByStatus<T extends {status:string}>(reports, status)`.
  - Types: `ReportRow`, `AdminReport extends ReportRow { reporterName, guideName, guideUserId: string | null }`.
  - Async: `submitGuideReport(guideProfileId, reasonCode, details)`, `fetchAdminReports()`, `updateReportStatus(reportId, status, notes, adminId)`, `setGuideHidden(guideProfileId, hidden, adminId)`.

- [ ] **Step 1: Write the failing tests** in `src/lib/reports.test.ts`

```ts
import { describe, expect, it } from 'vitest'
import { filterReportsByStatus, reportReasonLabel } from './reports'

describe('reportReasonLabel', () => {
  it('labels known codes and falls back to Other', () => {
    expect(reportReasonLabel('unsafe_behavior')).toBe('Felt unsafe')
    expect(reportReasonLabel('no_show')).toBe("Guide didn't show up")
    expect(reportReasonLabel('bogus')).toBe('Other')
    expect(reportReasonLabel('')).toBe('Other')
  })
})

describe('filterReportsByStatus', () => {
  const reports = [
    { id: 'r1', status: 'open' },
    { id: 'r2', status: 'resolved' },
  ]

  it("'all' returns everything; a status filters exactly", () => {
    expect(filterReportsByStatus(reports, 'all')).toHaveLength(2)
    expect(filterReportsByStatus(reports, 'open')).toHaveLength(1)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/reports.test.ts`
Expected: FAIL — cannot find module `./reports`.

- [ ] **Step 3: Implement `src/lib/reports.ts`**

Reason codes + labels (unsafe_behavior→'Felt unsafe', misleading_listing→'Misleading listing', harassment→'Harassment', overcharging→'Overcharging', no_show→"Guide didn't show up", other→'Other'). `submitGuideReport`: insert `{ target_type: 'guide', target_id, reason: code, details: trimmed || null }` (reporter from session via RLS `auth.uid()` — pass reporterId explicitly and set it). `fetchAdminReports`: reports desc + profiles (id/full_name) + guide_profiles (id/display_name/user_id) merged in parallel; secondary failures surface as errors (Phase 15/G lesson). `updateReportStatus`: set status, `resolution_notes`, `resolved_by`, `resolved_at` (now) for resolved/dismissed. `setGuideHidden`: update `guide_profiles.is_hidden` + best-effort audit (`action: 'guide.visibility.update'`).

- [ ] **Step 4: Run tests + lint**

Run: `npx vitest run src/lib/reports.test.ts && npm run lint`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/reports.ts src/lib/reports.test.ts
git commit -m "Add reports data layer with reason codes and guide actions"
```

---

### Task 2: Content data layer

**Files:**
- Create: `src/lib/content.ts`
- Test: `src/lib/content.test.ts`

**Interfaces:**
- Produces:
  - Pure: `slugify(name: string): string`, `validateDestinationInput(input): string | null`, `parseHighlights(text: string): string[]`.
  - Types: `DestinationInput` (slug, name, category, description, location, image_url, image_alt, best_time, starting_from, per_person_per_night, transport_from_dhaka, highlights: string[], featured: boolean), `AdminReview` (reviews row + `guideName`).
  - Async: `fetchAdminDestinations()`, `createDestination(input)`, `updateDestination(id, input)`, `deleteDestination(id)`, `fetchAdminReviews()`, `setReviewStatus(reviewId, status)`.

- [ ] **Step 1: Write the failing tests** in `src/lib/content.test.ts`

```ts
import { describe, expect, it } from 'vitest'
import { parseHighlights, slugify, validateDestinationInput } from './content'

describe('slugify', () => {
  it('lowercases and hyphenates', () => {
    expect(slugify("Cox's Bazar")).toBe('cox-s-bazar')
    expect(slugify('  Saint  Martin ')).toBe('saint-martin')
    expect(slugify('!!!')).toBe('')
  })
})

describe('parseHighlights', () => {
  it('splits on commas/newlines and drops blanks', () => {
    expect(parseHighlights('Beach, surfing\n\nSunset')).toEqual(['Beach', 'surfing', 'Sunset'])
  })
})

describe('validateDestinationInput', () => {
  const base = { name: 'Sajek', slug: 'sajek', category: 'Mountains', starting_from: 1000 }

  it('accepts a valid input', () => {
    expect(validateDestinationInput(base)).toBeNull()
  })

  it('rejects missing required fields and negative prices', () => {
    expect(validateDestinationInput({ ...base, name: ' ' })).not.toBeNull()
    expect(validateDestinationInput({ ...base, slug: '' })).not.toBeNull()
    expect(validateDestinationInput({ ...base, category: '' })).not.toBeNull()
    expect(validateDestinationInput({ ...base, starting_from: -5 })).not.toBeNull()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/content.test.ts`
Expected: FAIL — cannot find module `./content`.

- [ ] **Step 3: Implement `src/lib/content.ts`**

Pure helpers per tests. CRUD mirrors `guides.ts` result conventions (`{ data, error }` / `{ error }`). `fetchAdminDestinations`: destinations order by name. `fetchAdminReviews`: reviews order desc + guide display-name map (reuse `guideNameMap` from `admin.ts`).

- [ ] **Step 4: Run tests + lint**

Run: `npx vitest run src/lib/content.test.ts && npm run lint`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/content.ts src/lib/content.test.ts
git commit -m "Add content data layer for destinations and review moderation"
```

---

### Task 3: Traveller report form on GuideDetails

**Files:**
- Modify: `src/pages/GuideDetails.tsx`

**Interfaces:**
- Consumes: `REPORT_REASONS`, `submitGuideReport` (Task 1); `useAuth`, `useAuthModal` (existing patterns).

- [ ] **Step 1: Add the report control** — subtle "Report guide" button (Flag icon, muted styling) next to the header booking CTA (~line 227 area). Hidden when `user?.id === guide.user_id`. Signed-out click → `openAuth('signup')`.

- [ ] **Step 2: Add the inline panel** — toggled by the button: reason `<select>` from `REPORT_REASONS`, details `<textarea>`, submit → `submitGuideReport(guide.id, reason, details)`; success toast "Report sent. Our team will review it." + panel closes; errors surfaced inline (`role="alert"`). Submit disabled while pending.

- [ ] **Step 3: Verify**

Run: `npm run lint && npm run build && npm test`
Expected: all PASS.

Manual check: signed-out → auth modal; signed-in → panel submits; own profile → no button.

- [ ] **Step 4: Commit**

```bash
git add src/pages/GuideDetails.tsx
git commit -m "Add traveller guide-report form to public guide profiles"
```

---

### Task 4: Admin reports page + route

**Files:**
- Create: `src/pages/portal/AdminReportsPage.tsx`
- Modify: `src/App.tsx` (replace `/admin/reports` placeholder; lazy import)

**Interfaces:**
- Consumes: `fetchAdminReports`, `updateReportStatus`, `setGuideHidden` (Task 1); `setAccountStatus` from `src/lib/admin.ts` (guide suspend/restore by `guideUserId`).

- [ ] **Step 1: Build `AdminReportsPage`** (portal list pattern): status chips (All/Open/Reviewing/Resolved/Dismissed) via `filterReportsByStatus`; each card shows reporter name, guide name, reason label, details, created date. Actions: status buttons set status (+ optional resolution note input saved with it); for guide reports also: Suspend guide account / Restore account (two-step confirm, via `setAccountStatus(guideUserId, …)`) and Hide profile / Unhide (via `setGuideHidden`). Local state updates + toasts on success.

- [ ] **Step 2: Wire route** — lazy import; replace the `/admin/reports` placeholder element.

- [ ] **Step 3: Verify**

Run: `npm run lint && npm run build && npm test`
Expected: all PASS.

- [ ] **Step 4: Commit**

```bash
git add src/pages/portal/AdminReportsPage.tsx src/App.tsx
git commit -m "Add admin reports inbox with guide actions"
```

---

### Task 5: Admin content + activity pages and routes

**Files:**
- Create: `src/pages/portal/AdminContentPage.tsx`
- Create: `src/pages/portal/AdminActivityPage.tsx`
- Modify: `src/App.tsx` (replace `/admin/content` placeholder; add `/admin/activity` route)
- Modify: `src/layouts/AdminLayout.tsx` (Activity sidebar item)

**Interfaces:**
- Consumes: content CRUD + review moderation (Task 2); `admin_audit_logs` reads.

- [ ] **Step 1: Build `AdminContentPage`** — two sections:
  - *Destinations*: table/list (image thumb, name, slug, category, featured badge) with Add button opening an inline form (all `DestinationInput` fields; highlights as one comma-separated input parsed by `parseHighlights`; slug auto-filled from name via `slugify` until manually edited). Edit populates the form; Delete uses two-step confirm. Save validates via `validateDestinationInput`.
  - *Reviews*: list (guide name, reviewer, rating, comment, status badge) with Hide / Restore(published) / Remove buttons via `setReviewStatus`.

- [ ] **Step 2: Build `AdminActivityPage`** — `admin_audit_logs` desc list: admin name (profiles map, fallback 'Unknown admin'), action, resource type/id, time. Read-only; simple list pattern.

- [ ] **Step 3: Wire routes + sidebar** — lazy imports; replace `/admin/content` placeholder; add `path="activity"`; add `{ label: 'Activity', to: '/admin/activity', icon: History }` to `AdminLayout` nav (import `History` from lucide-react).

- [ ] **Step 4: Verify**

Run: `npm run lint && npm run build && npm test`
Expected: all PASS.

Manual checks: edit a destination price → public destination page updates; hide a review → gone from guide profile; activity log shows suspend/hide actions.

- [ ] **Step 5: Commit**

```bash
git add src/pages/portal/AdminContentPage.tsx src/pages/portal/AdminActivityPage.tsx src/App.tsx src/layouts/AdminLayout.tsx
git commit -m "Add admin content management and activity log pages"
```

---

### Task 6: Documentation

**Files:**
- Modify: `DEVELOPMENT_STATUS.md`

**Interfaces:**
- Consumes: nothing.

- [ ] **Step 1: Update `DEVELOPMENT_STATUS.md`** — mark 16/H shipped (destinations CRUD, review moderation, reports inbox + traveller guide-reporting, activity log); keep the known partial-suspension limit noted; update test count (70 + new reports/content tests) in both places.

- [ ] **Step 2: Verify and commit**

Run: `npm run lint && npm test && npm run build`
Expected: all PASS.

```bash
git add DEVELOPMENT_STATUS.md
git commit -m "Document content management, reports, and activity log"
```

---

## Self-Review notes

- **Spec coverage:** traveller reporting (Task 3), admin inbox + guide actions (Task 4), destination CRUD + review moderation (Task 5), activity log (Task 5), docs (Task 6). All spec items have a task.
- **Type consistency:** `submitGuideReport`, `fetchAdminReports`, `updateReportStatus`, `setGuideHidden`, `fetchAdminDestinations`, `setReviewStatus`, reason codes, and helper names identical across tasks.
- **Review Focus:** reason fallback + status filter (Task 1 tests), slugify/parse/validate (Task 2 tests), self-report/auth-modal (Task 3 manual), hidden-review public invisibility (Task 5 manual).
- **Proportion:** plan pins signatures, fixtures, and file paths — not JSX bodies.
