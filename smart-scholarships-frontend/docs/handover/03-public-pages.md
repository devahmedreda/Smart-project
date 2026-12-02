# Handover 03 — Public pages (home, directory, details, auth)

## What was done
- `index.html`: hero + quick search, platform numbers, 3 featured scholarships, how-it-works.
- `scholarships.html`: search, filters (country, degree, funding, major), sort, pagination; **state kept in the URL**.
- `scholarship.html?id=`: details, match ring + breakdown + reasons/weaknesses (students), apply form (statement ≥ 50 chars), save button, similar scholarships.
- `auth.html`: login/register tabs, student/provider picker, password policy validation, automatic login after register, `?next=` redirect (same-site only), demo-account buttons (mock only).
- Loading skeletons, empty states, error states with retry.

## Files
`index.html scholarships.html scholarship.html auth.html` · `js/pages/index.js scholarships.js scholarship.js auth.js` · `js/components/ui.js`

## How to try it
Home → search "DAAD" → filter Master + Full → open a scholarship → (log in as demo student) → see match ring → apply with a short text (error) then a ≥ 50-char text (success) → apply again (already applied).

## Needs from the backend
`POST /auth/register`, `POST /auth/login`, `GET /scholarships` (filters/sort/pagination), `GET /scholarships/{id}` (with `match`, `is_saved`, `application` for students), `POST /applications/apply`, saved-scholarships (optional).
Home numbers (+250 / +45 / 94%) are **static** — optionally `GET /stats/public`.

## Known issues / notes
- Scholarship texts are shown as the backend returns them (not translated).
- The "94% accuracy" figure on the home page is marketing text from the design, not a measured value.

## Next
Handover 04 — student pages.
