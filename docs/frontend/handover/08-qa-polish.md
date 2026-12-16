# Handover 08 — QA, responsive, accessibility

## What was done / verified (real browser, against the Docker container)
- Flows: demo login, role redirects, wrong-role redirect, directory filters, details, apply (validation + success), applicants ranking, admin dashboard, language switch (RTL ↔ LTR).
- No console errors on the visited pages; JS syntax check and i18n key check pass (318 keys, 294 used).
- Responsive: phone width (375px) without horizontal scroll; hamburger menu; tables scroll inside their wrapper.
- Fixed during QA: bidi of dates (`.date`), bidi of the "3 خطوات" stat, applications count in the student stats, email alignment in the applicants table.
- Accessibility basics: labels on inputs, skip link, `aria-live` on result areas, `role="alert"` for errors, visible focus.

## Files
`tools/check-i18n.mjs` · `docs/frontend/CONTRIBUTING.md` (definition of done)

## How to try it
Use the smoke test in `docs/frontend/BACKEND_HANDOVER.md §5` — it works both in mock mode and against the real backend.

## Needs from the backend
Run the smoke test after integration and report mismatches (endpoint + request + response).

## Known issues / not done yet
- No automated tests (unit/e2e) — manual checklist only. Suggested next: Playwright for the 8-step smoke test.
- Not every page was compared pixel-by-pixel with the Figma (view-only file); colors/sizes were matched by eye.
- Registration, CV upload with a real file, provider publish/edit and the English layout of every page were not clicked through in this QA pass.
- Screen-reader pass not done beyond semantic basics.
- Mobile designs don't exist in Figma; the mobile layout is a reasonable adaptation.
