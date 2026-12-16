# Handover 02 — Core: config, API client, auth, mock backend

## What was done
- `js/config.js`: environment-driven config + the enums that must match the backend (roles, statuses, degrees, funding, countries, majors).
- `js/api.js`: **the only place that calls the backend**. Bearer token, `Accept-Language`, timeout, FastAPI `422` parsing, 401 → logout, upload progress (XHR), normalized `ApiError{status,code,message,fields}`. Every endpoint is listed in the `api` object.
- `js/auth.js`: token/user storage, JWT payload decode (display only), expiry check, `requireRole()` guard, logout.
- **Mock backend** (`js/mocks/`): implements the whole contract with the same JSON, status codes and error codes, role/ownership checks, and a simplified match formula (GPA 30 pts + similarity 70 pts). Data persists in `localStorage["ssp.mockDb"]`.
- Runtime switch: `js/env.js` (`USE_MOCK`, `API_BASE_URL`, `DEMO_LOGIN`).

## Files
`js/env.js config.js api.js auth.js` · `js/mocks/server.js seed.js` · `docs/frontend/API_CONTRACT.md AUTH_FLOW.md`

## How to try it
Login page → demo buttons (mock mode). DevTools → Application → Local Storage: `ssp.token`, `ssp.user`, `ssp.mockDb`. Delete `ssp.mockDb` to reset demo data.

## Needs from the backend  ⟵ most important handover
1. Implement the endpoints in `API_CONTRACT.md` with the **same JSON shapes and error `code`s**.
2. Decide the open items: login **JSON** (we send `{email,password}`), ids int vs UUID, GPA scale 4.0.
3. CORS or the nginx proxy (`BACKEND_HANDOVER.md §2`).
4. Return `{detail, code}` on every error.

## Known issues / notes
- Mock tokens are unsigned; the real JWT only needs `sub`, `role`, `exp`.
- Mock mode is all-or-nothing (no per-endpoint switch).

## Next
Handover 03 — public pages.
