# Pages reference

Each page = one `.html` file + one script in `js/pages/`. Names match the Figma frames.
Every page starts with `initPage({ page, roles, titleKey })` (see `js/app.js`) which sets language/direction, runs the **role guard**, and renders the shared header/footer.

States every data-driven section implements: **loading** (skeleton) → **empty** (friendly message + CTA) → **error** (message + retry button) → **content**.

| Page | Access | Script | API calls |
|---|---|---|---|
| `index.html` | public | `pages/index.js` | `GET /scholarships` (3 featured) |
| `scholarships.html` | public | `pages/scholarships.js` | `GET /scholarships` |
| `scholarship.html?id=` | public (student extras) | `pages/scholarship.js` | `GET /scholarships/{id}`, `GET /scholarships` (similar), `POST /applications/apply`, saved-scholarships |
| `auth.html` | public | `pages/auth.js` | `POST /auth/register`, `POST /auth/login` |
| `student-profile.html` | Student | `pages/student-profile.js` | `GET/PUT /students/profile`, `POST /students/cv-upload` |
| `student-dashboard.html` | Student | `pages/student-dashboard.js` | `GET /students/profile`, `/recommendations`, `/applications`, `/saved-scholarships` |
| `provider-dashboard.html` | Provider | `pages/provider-dashboard.js` | `GET /auth/me`, `/providers/me/stats`, `/providers/me/scholarships`, `DELETE /scholarships/{id}` |
| `add-scholarship.html[?id=]` | Provider (verified) | `pages/add-scholarship.js` | `GET /auth/me`, `POST /scholarships` or `GET`+`PATCH /scholarships/{id}` |
| `applicants.html?scholarshipId=` | Provider | `pages/applicants.js` | `GET /scholarships/{id}/applicants`, `PATCH /applications/{id}/status` |
| `admin-dashboard.html` | Admin | `pages/admin-dashboard.js` | `GET /admin/stats`, `/admin/providers`, `/admin/scholarships`, `PATCH …/verify`, `PATCH …/review` |

Guard behaviour: not logged in → `auth.html?next=<page>`; wrong role → that role's own dashboard (`HOME_BY_ROLE` in `js/config.js`).

---

## index.html — Home
Hero with quick search (submits `q`, `country`, `degree` to `scholarships.html`), platform numbers (**static** for now — a public stats endpoint is suggested in the notes), 3 featured scholarships (sorted by match for students, newest otherwise), "how the AI engine works".

## scholarships.html — Directory
Search box, filters (country select; degree & funding checkboxes; major select), sort (newest / deadline / match for students), pagination (9 per page).
**The filter state lives in the URL** (`?q=&country=&degree=Master&degree=PhD&sort=&page=`), so results are shareable and back/forward works. Filters are sent exactly like that to `GET /scholarships`.

## scholarship.html — Details & apply
- Header: title, degree/funding/verified/closed pills, provider • country • deadline (+ days left when ≤ 30).
- Sections: about, requirements (one bullet per line of `requirements_text`), min GPA/major pills.
- Side card by role: guest → "log in to see your match"; student → match ring (`match_score`), GPA/similarity breakdown, ✓ reasons, ! weaknesses, apply/save buttons, or the current application status; provider/admin → info only.
- Apply form (student, open, profile ready): statement 50–2000 chars. Blocked with a message if the profile/CV is incomplete (and the backend must block it too: `PROFILE_INCOMPLETE`).
- "Similar scholarships": same degree level, excluding the current one.

## auth.html — Login / Register
Two tabs. Register has a role picker (Student / Provider). Provider fields: organization name, country, website, with a note about admin verification. After a successful register the FE logs in automatically and redirects to the role's dashboard (or `?next=`). **Demo buttons** are only visible when `USE_MOCK=true && DEMO_LOGIN=true`.
`?mode=register` opens the register tab.

## student-profile.html — Academic profile + CV
Completion bar (from the backend `completion`), degree / major / GPA / IELTS, skills chips (add/remove; auto-filled from the CV), drag-and-drop **PDF-only** CV upload with progress, read-only extracted text. "Save" → `PUT /students/profile` → dashboard. Upload errors: wrong type, > 5 MB, scanned PDF (`SCANNED_PDF`).

## student-dashboard.html — Student dashboard
Sidebar (name + completion + links), 4 stat cards (profile %, applications count, matching count, best match), tabs: **Recommended** (cards sorted by match), **My applications** (table with status pill), **Saved**. Stats are derived from the same responses — no extra endpoint.

## provider-dashboard.html — Provider dashboard
Banner if the provider isn't verified (can't publish), 4 stat cards, table of the provider's scholarships (applicants link, deadline, status = Pending review / Rejected / Active / Closed), Edit and Delete (with a confirm dialog).

## add-scholarship.html — Publish / edit
Form with client validation (future deadline, GPA 0–4, required fields). New scholarships go to **admin review** (`review_status = Pending`). Unverified providers see a message instead of the form.

## applicants.html — Applicants of one scholarship
Counts per status, status filter, table **in server order (score desc)** with GPA, major, IELTS, AI score (colored), status, and Accept / Shortlist / Reject buttons (disabled when already in that state).

## admin-dashboard.html — Admin
Tabs: **Overview** (4 stats, monthly bar chart in pure CSS, score distribution bars), **Provider verification** (pending list → Verify), **Scholarship review** (pending list → Approve / Reject). Tab labels show pending counts.
