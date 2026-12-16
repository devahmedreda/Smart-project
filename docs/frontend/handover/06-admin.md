# Handover 06 — Admin dashboard

## What was done
- `admin-dashboard.html` with 3 tabs: **Overview** (4 stats, monthly applications bar chart in pure CSS, match-score distribution), **Provider verification** (pending list → Verify), **Scholarship review** (pending list → Approve / Reject). Tabs show pending counts.

## Files
`admin-dashboard.html` · `js/pages/admin-dashboard.js`

## How to try it
Demo admin → Provider verification → verify "مؤسسة المستقبل" → log in as `pending@provider.test` → the banner is gone. Review tab → approve the pending scholarship → it appears in the public directory.

## Needs from the backend
`GET /admin/stats`, `GET /admin/providers?verified=false`, `PATCH /admin/providers/{id}/verify`, `GET /admin/scholarships?review=Pending`, `PATCH /admin/scholarships/{id}/review`. Admin accounts are **seeded**, never registered through the API.

## Known issues / notes
- Figma shows a single admin screen; the provider-verification and review tabs are our minimal useful version (pending lists).
- No "un-verify" button in the UI (the API supports `is_verified:false`).
- Charts are CSS only (no chart library) to keep "no build tools".

## Next
Handover 07 — Docker.
