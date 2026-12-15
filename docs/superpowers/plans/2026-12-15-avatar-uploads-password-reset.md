# Avatar Uploads + Password Reset — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let travellers upload/remove a real profile photo and reset their own password by email, entirely on free tiers.

**Architecture:** Avatar files go to the existing public `guide-photos` bucket under each user's own `{uid}/` folder (policies already exist); the resulting public URL is saved to `profiles.avatar_url` via the existing `updateProfile`. Password reset uses Supabase's built-in mailer (`resetPasswordForEmail`) and a recovery-session `updateUser`, with two new public pages.

**Tech Stack:** React 19, TypeScript, Vite, react-router-dom 7, Supabase JS, Vitest, oxlint.

**Spec:** `docs/superpowers/specs/2026-12-15-avatar-uploads-password-reset-design.md`

## Global Constraints

- Everything stays on free tiers. No custom SMTP, no paid image transforms, no new external accounts.
- Reuse the `guide-photos` bucket. **Do not add SQL or require re-running `guides_admin.sql`.**
- Avatar files: JPG/PNG/WebP only, ≤ 5 MB (mirror `uploadGuidePhoto` limits in `src/lib/guides.ts:196-201`).
- Keep `profiles.avatar_url` updates on the existing owner-scoped `updateProfile` path.
- Recovery redirect base: `${import.meta.env.VITE_SITE_URL || window.location.origin}` (same convention as `src/hooks/usePageMeta.ts:43`).
- No new user-facing text uses emojis. Match existing `btn`, `field-label`, `field-shell`, `field-control`, toast, and `AuthPageShell` patterns.
- `npm run lint`, `npm test`, `npm run build` must all pass at the end.

## Review Focus

- A file **just over** the 5 MB limit is rejected with a clear message; exactly at the boundary is accepted.
- A non-image selection (PDF, GIF, SVG) is rejected before any upload attempt.
- Removing an avatar whose URL points to a **foreign host** (not our bucket) never calls `storage.remove` and never throws.
- Opening `/reset-password` **without a valid recovery session** shows a "request a new link" message instead of a broken form.
- Requesting a reset for an **unknown email** shows the same generic success text (no account enumeration).

---

### Task 1: Avatar storage helpers

**Files:**
- Create: `src/lib/avatar.ts`
- Test: `src/lib/avatar.test.ts`

**Interfaces:**
- Consumes: `supabase` from `./supabase`.
- Produces:
  - `validateAvatarFile(file: File): string | null` — `null` when valid, else an error message.
  - `uploadAvatar(userId: string, file: File): Promise<{ url: string | null; error: string | null }>`
  - `avatarStoragePath(url: string | null | undefined): string | null` — object path when the URL is in `guide-photos`, else `null`.
  - `removeAvatar(userId: string, url: string | null | undefined): Promise<void>` — best-effort delete of a prior avatar in our bucket.

- [ ] **Step 1: Write the failing tests** in `src/lib/avatar.test.ts`

```ts
import { describe, expect, it } from 'vitest'
import { avatarStoragePath, validateAvatarFile } from './avatar'

function fakeFile(type: string, size: number) {
  return { type, size } as File
}

describe('validateAvatarFile', () => {
  it('accepts JPG, PNG, and WebP under 5 MB', () => {
    expect(validateAvatarFile(fakeFile('image/jpeg', 1024))).toBeNull()
    expect(validateAvatarFile(fakeFile('image/png', 1024))).toBeNull()
    expect(validateAvatarFile(fakeFile('image/webp', 5 * 1024 * 1024))).toBeNull()
  })

  it('rejects a file just over 5 MB', () => {
    expect(validateAvatarFile(fakeFile('image/jpeg', 5 * 1024 * 1024 + 1))).not.toBeNull()
  })

  it('rejects non-JPG/PNG/WebP images such as gif and svg', () => {
    expect(validateAvatarFile(fakeFile('image/gif', 1024))).not.toBeNull()
    expect(validateAvatarFile(fakeFile('image/svg+xml', 1024))).not.toBeNull()
  })

  it('rejects a non-image file', () => {
    expect(validateAvatarFile(fakeFile('application/pdf', 1024))).not.toBeNull()
  })
})

describe('avatarStoragePath', () => {
  const base = 'https://demo.supabase.co/storage/v1/object/public/guide-photos/'

  it('extracts the object path for our bucket', () => {
    expect(avatarStoragePath(`${base}abc/avatar-1.jpg`)).toBe('abc/avatar-1.jpg')
  })

  it('returns null for an empty or foreign URL', () => {
    expect(avatarStoragePath(null)).toBeNull()
    expect(avatarStoragePath('')).toBeNull()
    expect(avatarStoragePath('https://example.com/face.jpg')).toBeNull()
  })
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/lib/avatar.test.ts`
Expected: FAIL — `Failed to resolve import './avatar'`.

- [ ] **Step 3: Implement `src/lib/avatar.ts`**

Mirror `uploadGuidePhoto` (`src/lib/guides.ts:191-215`). Allowed types `['image/jpeg','image/png','image/webp']`; size limit `5 * 1024 * 1024`. `uploadAvatar` builds path `${userId}/avatar-${Date.now()}.${ext}`, uploads to `guide-photos` with `{ cacheControl: '3600', upsert: false }`, returns `getPublicUrl(path)`. `avatarStoragePath` returns the substring after `/guide-photos/` only when the url contains that segment, else `null`. `removeAvatar` no-ops when `avatarStoragePath` is null; otherwise calls `supabase.storage.from('guide-photos').remove([path])` and swallows errors.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/lib/avatar.test.ts`
Expected: PASS (9 assertions across 6 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/avatar.ts src/lib/avatar.test.ts
git commit -m "Add avatar upload helpers"
```

---

### Task 2: Auth provider password-reset methods

**Files:**
- Modify: `src/context/auth.ts`
- Modify: `src/context/AuthProvider.tsx`
- Test: `src/lib/auth-errors.test.ts` (existing — no change required; run to confirm green)

**Interfaces:**
- Consumes: `supabase`, `authErrorMessage`, `isSupabaseConfigured`.
- Produces on `AuthContextValue`:
  - `requestPasswordReset: (email: string) => Promise<AuthResult>`
  - `completePasswordReset: (password: string) => Promise<AuthResult>`

- [ ] **Step 1: Add the two methods to `AuthContextValue`** in `src/context/auth.ts` (after `changePassword`).

```ts
requestPasswordReset: (email: string) => Promise<AuthResult>
completePasswordReset: (password: string) => Promise<AuthResult>
```

- [ ] **Step 2: Implement in `src/context/AuthProvider.tsx`** (alongside `changePassword`, `AuthProvider.tsx:234`).

`requestPasswordReset(email)`: if `!isSupabaseConfigured` return the "not configured" error. Compute `const redirectTo = `${(import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/$/, '')}/reset-password``. Call `supabase.auth.resetPasswordForEmail(email, { redirectTo })`; return `{ error: error ? authErrorMessage(error.message) : null }`.
`completePasswordReset(password)`: no `user` guard (recovery session may lag). Call `supabase.auth.updateUser({ password })`; map errors through `authErrorMessage`; on success return `{ error: null }`.

- [ ] **Step 3: Add both to the `useMemo` value and dependency array** in `AuthProvider` (around `AuthProvider.tsx:249-281`).

- [ ] **Step 4: Verify the build type-checks**

Run: `npm run build`
Expected: PASS (no missing-property errors on the context).

- [ ] **Step 5: Commit**

```bash
git add src/context/auth.ts src/context/AuthProvider.tsx
git commit -m "Add password reset methods to AuthProvider"
```

---

### Task 3: Forgot-password and reset-password pages, routes, and login link

**Files:**
- Create: `src/pages/ForgotPassword.tsx`
- Create: `src/pages/ResetPassword.tsx`
- Modify: `src/App.tsx` (lazy imports + two public routes inside `SiteLayout`)
- Modify: `src/components/auth/AuthForm.tsx` (Forgot-password link when `isLogin && !compact`)

**Interfaces:**
- Consumes: `requestPasswordReset`, `completePasswordReset` (Task 2); `AuthPageShell`; `usePageMeta`; `useToast`; `useAuth` (`user`, `loading`).
- Produces: routes `/forgot-password` and `/reset-password`.

- [ ] **Step 1: Create `ForgotPassword` page.** Wrap an email form in `AuthPageShell` (`eyebrow="Reset password"`). Use `usePageMeta({ title: 'Reset your password', noindex: true })`. On submit: validate non-empty email, call `requestPasswordReset(email)`. On any non-network result show the **generic** success text: "If an account exists for that email, we've sent a reset link. Check your inbox." Do not reveal whether the address exists. Show errors (e.g. rate limit) from the returned `error`. Disable the button while submitting (mirror `PasswordForm` spinner pattern in `Profile.tsx:437-450`). Add a link back to `/login`.

- [ ] **Step 2: Create `ResetPassword` page.** `usePageMeta({ title: 'Set a new password', noindex: true })`. Use `useAuth()` to read `user` and `loading`. While `loading`, show a neutral loading state. If not `loading` and no `user`, render a "This reset link is invalid or expired. Request a new one." message with a link to `/forgot-password` (Review Focus: no broken form). If a session exists, show new + confirm password fields (validation: ≥ 8 chars, match) and call `completePasswordReset(password)`; on success show "Password updated" and a link to `/login`.

- [ ] **Step 3: Wire routes in `src/App.tsx`.** Add lazy imports near the other auth pages and add inside the `SiteLayout` block (next to `login`/`register`, `App.tsx:169-170`):

```tsx
<Route path="forgot-password" element={<ForgotPassword />} />
<Route path="reset-password" element={<ResetPassword />} />
```

- [ ] **Step 4: Add the login link in `AuthForm.tsx`.** In the `isLogin && !compact` case, render directly under the password field:

```tsx
<Link to="/forgot-password" className="mt-1 inline-block text-[12px] font-semibold text-pine hover:underline">
  Forgot password?
</Link>
```

(Place it so it does not appear inside the modal/compact form or the signup form.)

- [ ] **Step 5: Verify lint, build, and existing tests**

Run: `npm run lint && npm run build && npm test`
Expected: all PASS (tests still 6 files/44 prior + new avatar suite).

- [ ] **Step 6: Commit**

```bash
git add src/pages/ForgotPassword.tsx src/pages/ResetPassword.tsx src/App.tsx src/components/auth/AuthForm.tsx
git commit -m "Add forgot/reset password pages and routes"
```

---

### Task 4: Avatar upload UI in Profile

**Files:**
- Modify: `src/pages/Profile.tsx` (the `ProfileDetailsForm` avatar control, `Profile.tsx:243-262`)

**Interfaces:**
- Consumes: `uploadAvatar`, `validateAvatarFile`, `removeAvatar` (Task 1); existing `updateProfile`, `useAuth().user`.
- Produces: none downstream (leaf UI).

- [ ] **Step 1: Replace the URL-only control** with: an avatar preview (reuse the image/initial block already in `Profile.tsx:71-82`), an **Upload photo** button that opens a hidden `<input type="file" accept="image/jpeg,image/png,image/webp">`, and a **Remove photo** button shown only when an avatar exists.

- [ ] **Step 2: Implement the upload handler.** On file select: `const err = validateAvatarFile(file); if (err) { setError(err); return }`. Then `uploadAvatar(user.id, file)`; on error surface it; on success call `onSave({ ..., avatar_url: url })` (reusing the form's save path so `full_name/phone/bio` are not lost — read current state values), and `void removeAvatar(user.id, previousUrl)` to clean up the old file. Show a toast "Photo updated." Reset the file input value so the same file can be reselected.

- [ ] **Step 3: Implement the remove handler.** Call `onSave({ ..., avatar_url: '' })` then `void removeAvatar(user.id, previousUrl)`; toast "Photo removed." The initial-letter block returns because `avatar_url` is empty.

- [ ] **Step 4: Keep the URL field** below as a secondary "or paste an image link" input; no behavior change.

- [ ] **Step 5: Verify**

Run: `npm run lint && npm run build && npm test`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/pages/Profile.tsx
git commit -m "Add avatar upload and removal to profile"
```

---

### Task 5: Documentation

**Files:**
- Modify: `DEVELOPMENT_STATUS.md`

**Interfaces:**
- Consumes: nothing.
- Produces: nothing.

- [ ] **Step 1: Update `DEVELOPMENT_STATUS.md`.**
  - Phase table: mark `14.1` avatar upload + password reset as **Code complete; verify** (keep Bengali i18n / analytics as still not started).
  - Known issues: replace the "avatar is a URL field" note with "avatar uploads work; files stored in the shared `guide-photos` bucket" and add "password-reset emails use Supabase's built-in mailer (free, rate-limited / project-team only until custom SMTP is configured)."
  - Setup section: add "Add `<siteUrl>/reset-password` to Supabase → Authentication → URL Configuration → Redirect URLs."

- [ ] **Step 2: Commit**

```bash
git add DEVELOPMENT_STATUS.md
git commit -m "Document avatar uploads and password reset"
```

---

## Self-Review notes

- **Spec coverage:** avatar helpers (Task 1), reset methods (Task 2), pages/routes/link (Task 3), Profile UI (Task 4), docs incl. SMTP + URL-config (Task 5). All spec goals and constraints have a task.
- **Type consistency:** `validateAvatarFile`, `uploadAvatar`, `avatarStoragePath`, `removeAvatar`, `requestPasswordReset`, `completePasswordReset` are named identically wherever referenced.
- **Review Focus tests:** boundary/type/foreign-URL tests live in Task 1; the "no recovery session" and "unknown email generic" behaviors are manual checks inside Task 3's page steps.
- **Proportion:** plan stays at signatures + test assertions, not full component bodies.
