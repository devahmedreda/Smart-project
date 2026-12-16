# Handover 01 — Foundation (design system, layout, i18n/RTL)

## What was done
- Design tokens extracted from the Figma file (colors: navy `#1b2554`, teal `#0f8b7f`, status colors; spacing, radius, shadows, *Cairo* font).
- Base CSS, layout CSS (container, sticky header, mobile drawer menu, footer, dashboard shell with sidebar, grids, breakpoints at 640 / 960 px).
- Reusable component CSS (buttons, cards, forms, chips, tabs, tables, match ring/bar, toast, modal, dropzone, skeletons, CSS bar chart).
- Arabic (RTL, default) + English (LTR) with a header switch; dictionaries with 318 keys; `tools/check-i18n.mjs`.
- Shared header/footer rendered from one place (`js/components/layout.js`), role-aware navigation.
- Safe HTML templating helper (`html` tag) + DOM/format/validation utilities.

## Files
`css/tokens.css base.css layout.css components.css pages.css` · `js/i18n.js js/i18n/ar.js en.js` · `js/app.js` · `js/components/layout.js ui.js` · `js/utils/dom.js format.js validators.js` · `tools/check-i18n.mjs`

## How to try it
`docker compose up -d` → http://localhost:8080 → press **English** in the header (layout flips to LTR); resize to ~375px (hamburger menu appears, no horizontal scroll).

## Needs from the backend
Nothing yet.

## Known issues / notes
- Colors/sizes were read visually from the Figma (view-only file; no Dev Mode access). If designers have the exact values, update **only** `css/tokens.css`.
- Figma has desktop frames only; mobile layouts are our interpretation.
- The Cairo font loads from Google Fonts (needs internet).

## Next
Handover 02 — core (config, api, auth, mocks).
