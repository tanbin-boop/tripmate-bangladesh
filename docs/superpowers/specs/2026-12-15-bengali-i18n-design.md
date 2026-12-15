# Design: Bengali (bn-BD) language toggle (Phase 14.2)

Status: approved · Date: 2026-12-15 · Size: small-medium change

## Intent and why

Phase 14.2 in `DEVELOPMENT_STATUS.md` adds a Bengali (`bn-BD`) language option: a
local-market differentiator for TripMate Bangladesh. Visitors should be able to read the
site's own fixed text (menus, buttons, headings) in Bengali and switch back to English
with one click. Everything already translated by users (guide bios, reviews, content in
the database) is untouched.

## Goals

- A **EN / বাংলা** toggle in the top navigation, visible on every public page.
- The choice persists across visits (localStorage) and defaults to English.
- Core fixed text translates: navigation, footer, homepage hero + primary CTAs, and the
  login/register page titles and form labels.
- Prices stay in taka with Western digits and the ৳ symbol, exactly as today.

## Non-goals

- Translating every string in all 118 source files in this increment. The dictionary is
  built to grow page-by-page; remaining pages follow in later increments.
- Translating user-generated or database content (destination names, guide bios, reviews).
- Server-side rendering, URL-based locales (`/bn/...`), or number-system conversion to
  Bengali digits.

## Anti-goals

- A new i18n dependency. The site needs ~40 keys today; a 30-line context + dictionary
  beats installing `react-i18next` + `i18next` for that.
- Breaking English rendering: every Bengali key falls back to English when missing.

## Constraints

- Zero new npm dependencies. Everything stays free.
- State lives in a React context (`LanguageProvider`) beside the existing providers in
  `src/App.tsx`; dictionaries are plain typed objects in `src/lib/locales/`.
- `t(key)` resolves `bn[key] ?? en[key] ?? key` when language is `bn`, else `en[key]`.
- Must keep `npm run lint`, `npm test`, and `npm run build` green.

## Approaches considered

| Fork | Option | Trade-off | Chosen |
| --- | --- | --- | --- |
| Engine | **Hand-rolled context + dictionaries** | Zero deps; dictionary grows manually | ✅ |
| | `react-i18next` | Standard, plural/namespace features we don't need yet | |
| Scope | **Chrome + hero + auth first** | Demonstrable end-to-end toggle; sweep continues later | ✅ |
| | Every string in all pages now | Giant, risky diff across 118 files | |

## The how

1. **`src/lib/locales/en.ts` / `bn.ts`** — typed dictionaries (`en` is the source of truth
   for keys; `bn` is `Partial` so missing keys fall back safely).
2. **`src/lib/i18n.tsx`** — `LanguageProvider` (state + localStorage `tripmate-lang`),
   `useLanguage()` returning `{ lang, setLang, t }`. Pure helpers `resolve(key, lang)` and
   `nextLang(lang)` exported for tests.
3. **`src/components/LanguageToggle.tsx`** — small EN/বাংলা segmented control.
4. **Wiring** — `LanguageProvider` wraps the app inside `AuthProvider` in `src/App.tsx`;
   toggle rendered in `Navbar` (desktop + mobile).
5. **String swaps** — `Navbar`, `Footer`, `Home` hero/CTAs, `Login`/`Register` titles and
   `AuthForm` labels read from `t(...)`. Bengali copy is standard `bn-BD`, to be
   proofread by a native speaker before launch.
6. **Docs** — `DEVELOPMENT_STATUS.md`: mark 14.2 infrastructure + main surfaces shipped;
   note the remaining-page sweep as the follow-up.

## What's left to the builder

- Exact Bengali wording (standard, polite register) and which keys land in each surface.
- Toggle styling to match existing nav (small pill, `aria-pressed` states).

## Verification

- `npm run lint`, `npm test` (i18n helper tests: fallback, toggle, persistence parse),
  `npm run build`.
- Manual (owner): click বাংলা → nav/footer/hero/auth text flips; refresh → choice kept;
  click EN → English returns; prices unchanged (৳, Western digits).
