# Handover 05 — Provider pages

## What was done
- `provider-dashboard.html`: verification banner, 4 stats, scholarships table (applicants link, deadline, status), edit, delete with confirm dialog.
- `add-scholarship.html`: publish **and** edit (`?id=`) form with validation; blocked for unverified providers; new scholarships go to admin review.
- `applicants.html?scholarshipId=`: status counts, status filter, ranked table, Accept / Shortlist / Reject.

## Files
`provider-dashboard.html add-scholarship.html applicants.html` · `js/pages/provider-dashboard.js add-scholarship.js applicants.js`

## How to try it
Demo provider (verified: Chevening) → dashboard → applicants of the first scholarship → Accept one. Log in as `pending@provider.test` / `Provider@1234` → banner shown and the publish form is blocked.

## Needs from the backend
`GET /auth/me` (with `provider.is_verified`), `GET /providers/me/stats`, `GET /providers/me/scholarships`, `POST/PATCH/DELETE /scholarships`, `GET /scholarships/{id}/applicants` (**server-sorted by score desc**), `PATCH /applications/{id}/status`.
Rules: ownership check on every provider endpoint (403), `PROVIDER_NOT_VERIFIED` on publish, `review_status = Pending` on create, soft delete.

## Known issues / notes
- The PDF has `GET /providers/{id}/applicants`; the screen needs per-scholarship, so we use `GET /scholarships/{id}/applicants`.
- No student-detail modal yet (the statement of purpose is returned by the API but not displayed). Easy follow-up.

## Next
Handover 06 — admin dashboard.
