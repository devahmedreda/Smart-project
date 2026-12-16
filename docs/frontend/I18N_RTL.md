# Languages & RTL

Arabic (RTL) is the default; English (LTR) is available from the header button. The choice is saved in `localStorage["ssp.lang"]` and the page reloads.

## Translating text
- **Static text in HTML:** `<h1 data-i18n="home.title"></h1>`; attributes: `data-i18n-placeholder`, `data-i18n-aria-label`, `data-i18n-title`.
- **Dynamic text in JS:** `t("toast.saved")`, with params: `t("dashboard.welcome", { name })` for `"أهلًا بك، {name}"`.
- Missing key → falls back to Arabic, then to the key itself (visible in the UI, so you notice).
- Dictionaries: `js/i18n/ar.js`, `js/i18n/en.js` (identical key trees).

### Check before committing
```powershell
docker run --rm -v "${PWD}:/app" -w /app node:22-alpine node tools/check-i18n.mjs
# or, with Node installed:  node tools/check-i18n.mjs
```
Fails if a key is used but missing, or if ar/en differ.

## RTL rules we follow
1. `<html lang dir>` is set by `initI18n()` before anything renders.
2. CSS uses **logical properties** only: `margin-inline-start`, `padding-inline`, `inset-inline-end`, `text-align: start`, `border-inline-*` — never `left/right`.
3. Numbers, emails, URLs, IELTS/GPA values are wrapped with `.ltr` (or `dir="ltr"`) so they don't get reordered inside Arabic text.
4. **Dates** use `.date` (`unicode-bidi: plaintext`) because they mix Arabic month names with Latin digits.
5. Digits are Latin (`numberingSystem: "latn"`) in both languages for consistency with the design.
6. Icons/arrows that imply direction are text arrows inside translated strings (`←` / `→`), so each language controls its own.

## What is NOT translated
Data that comes from the backend (scholarship titles/descriptions, provider names, CV text). If you need bilingual content later, ask the backend for `title_ar`/`title_en` and pick by `getLang()`.
Backend **enum values** (`Master`, `Pending`, country codes) are translated in the UI via `degree.*`, `status.*`, `country.*`, `major.*`, `funding.*`.
Backend **error codes** are translated via `errors.<CODE>`; AI **reasons/weaknesses** via `reason.<CODE>` with `params`.

## Adding a language
Create `js/i18n/<code>.js`, register it in `i18n.js` (`DICTIONARIES`, `SUPPORTED`), decide its direction in `initI18n()`, and add a switch button.
