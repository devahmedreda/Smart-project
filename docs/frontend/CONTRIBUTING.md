# Contributing to the frontend

## Run locally
- **Docker (easiest):** `docker compose up -d` → http://localhost:8080
- **Without Docker:** any static server (ES modules don't work from `file://`). VS Code → *Live Server* → open `index.html` (port 5500).

## Conventions
- **Files:** pages `kebab-case.html`, scripts `js/pages/<page>.js`; one script per page.
- **JS:** ES modules, `const`/`let`, `async/await`, small functions, JSDoc on non-obvious ones. No globals except `window.__ENV__`.
- **HTML building:** always the `html\`…\`` tag from `utils/dom.js`. Never concatenate API data into `innerHTML` by hand. Use `raw()` only for markup you wrote.
- **CSS:** class names BEM-lite (`.block__element--modifier`); colors/spacing only from `tokens.css` variables; logical properties (no `left/right`).
- **Text:** never hard-code UI strings — use `t()` / `data-i18n` (both languages).
- **Errors:** let `ApiError` propagate to the page; show `errorMessage(error)`; for forms show field errors with `setFieldError`.
- **Accessibility:** every input has a `<label>`, buttons are `<button>`, status messages use `aria-live`/`role="alert"`, keep keyboard focus visible.
- **Enums:** use constants from `config.js`, not string literals.

## Adding things
See `ARCHITECTURE.md → How to add…`.

## Before opening a PR
1. `node tools/check-i18n.mjs` passes (see `I18N_RTL.md`).
2. Walk the pages you touched in **Arabic and English**, desktop and a ~375px phone width; no horizontal scroll.
3. DevTools console has no errors.
4. If you changed an endpoint shape: updated `api.js`, `mocks/server.js` **and** `API_CONTRACT.md`.
5. If you added a page: added to `Dockerfile` COPY list and `docs/frontend/PAGES.md`.

## Git
Branches `feature/<short-name>`, `fix/<short-name>`; small PRs; commit messages in English, imperative ("Add applicants table"). `.gitattributes` forces LF for shell scripts — don't change it.

## Definition of done for a screen
Matches Figma · RTL + LTR · loading/empty/error states · validation messages · works in mock **and** against the real API · documented in `PAGES.md`.
