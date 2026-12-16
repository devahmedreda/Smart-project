# API Contract (Frontend ⇄ Backend)

> **Source of truth for the integration.** The frontend calls exactly these endpoints (see `js/api.js`),
> and the mock backend (`js/mocks/server.js`) already behaves exactly like this — so the mock is a
> **runnable reference implementation** of the contract. If the backend needs to change something,
> change it **here + in `js/api.js`** in the same PR.
>
> Legend: 🟢 exists in the project document (PDF) · 🟡 **new** — the screens need it but the PDF does not list it.

- Base URL: `{API_BASE_URL}` = `http://localhost:8000/api/v1`
- Format: JSON (`Content-Type: application/json`) except CV upload (`multipart/form-data`)
- Auth: `Authorization: Bearer <JWT>` on every protected call
- Language: the FE sends `Accept-Language: ar|en` (optional to use)
- Dates: ISO-8601 UTC strings (`2027-01-30T23:59:00Z`)
- Numbers: `gpa`, `min_gpa` on a **4.0** scale; `ai_match_score` 0–100 with 2 decimals
- IDs: integers (if you prefer UUIDs, tell us — the FE treats ids as opaque values)

---

## 1. Conventions

### 1.1 Roles & enums (exact strings, case-sensitive)

| Name | Values |
|---|---|
| `role` | `Student` · `Provider` · `Admin` |
| `status` (application) | `Pending` · `Shortlisted` · `Accepted` · `Rejected` |
| `degree` (`degree_level`, `target_degree`) | `Bachelor` · `Master` · `PhD` |
| `funding_type` | `Full` · `Partial` |
| `review_status` (scholarship) | `Pending` · `Approved` · `Rejected` |
| `country` | codes: `UK DE US CA FR NL JP TR HU AU EU` (extend freely — FE needs a label per new code) |
| `major` / `required_major` | `ComputerScience ArtificialIntelligence DataScience Engineering BusinessAdministration PublicPolicy Medicine Any` (extend freely) |

> New country/major values need a translation in `js/i18n/ar.js` + `en.js` (`country.*`, `major.*`).

### 1.2 Error format

Every non-2xx response:

```json
{ "detail": "Human readable message", "code": "STABLE_MACHINE_CODE" }
```

- `detail` may be technical/English; **the FE shows its own translated text based on `code`.**
- FastAPI's default `422` is accepted as-is: `{"detail":[{"loc":["body","gpa"],"msg":"...","type":"..."}]}` — the FE maps `loc[-1]` to the form field.
- If `code` is missing the FE falls back to the HTTP status.

| HTTP | `code` | When |
|---|---|---|
| 400 | `PROFILE_INCOMPLETE` | apply without academic profile / CV |
| 400 | `DEADLINE_PASSED` | apply after the deadline |
| 401 | `INVALID_CREDENTIALS` | wrong email/password on login |
| 401 | `UNAUTHORIZED` | missing/expired/invalid token → **FE clears session and redirects to login** |
| 403 | `FORBIDDEN` | wrong role, or not the owner of the resource |
| 403 | `PROVIDER_NOT_VERIFIED` | provider tries to publish before admin verification |
| 404 | `NOT_FOUND` | resource missing (also use for resources the caller must not know exist) |
| 409 | `EMAIL_EXISTS` | register with an existing email |
| 409 | `ALREADY_APPLIED` | duplicate application (unique `ScholarshipID + StudentUserID`) |
| 413 | `FILE_TOO_LARGE` | CV > 5 MB |
| 415 | `INVALID_FILE_TYPE` | CV not a PDF |
| 422 | `VALIDATION_ERROR` | Pydantic validation (default FastAPI body) |
| 422 | `WEAK_PASSWORD` | password policy |
| 422 | `SCANNED_PDF` | CV has no extractable text (scanned image) |
| 429 | `RATE_LIMITED` | login attempts exceeded the configured limit |

### 1.3 Pagination
Query: `page` (1-based) and `page_size` (default 9, max 50). Response:
```json
{ "items": [ ... ], "total": 120, "page": 1, "page_size": 9 }
```

### 1.4 JWT
- Algorithm/secret: backend's choice. Lifetime: FE reads `exp` and logs out when expired.
- **Claims the FE reads (display/routing only, never for security):** `sub` (user id), `role`, `exp`, optional `name`.
- The backend must take `student_id` / `provider_id` **from the token**, never from the URL/body.

### 1.5 Public platform counts
`GET /public/stats` returns live counts for the home page:
```json
{ "scholarships_count": 8, "providers_count": 5, "countries_count": 4 }
```
`scholarships_count` counts active, approved, non-deleted scholarships; `providers_count` counts verified providers; `countries_count` counts distinct countries with a public scholarship.

---

## 2. Auth

### 🟢 `POST /auth/register` — public
Request:
```json
{ "full_name": "Ahmed Ali", "email": "a@b.com", "password": "Strong@123", "role": "Student" }
```
Provider adds: `"organization_name": "...", "country": "UK", "official_website": "https://..."` (website optional).
- `role` may only be `Student` or `Provider` (never `Admin`).
- Password policy (FE validates the same): ≥ 8 chars, upper + lower + digit.
- Student → also create an empty `StudentProfiles` row. Provider → create `Providers` row with `is_verified=false`.

`201` → the public user object (see `GET /auth/me`). Errors: `409 EMAIL_EXISTS`, `422 WEAK_PASSWORD | VALIDATION_ERROR`.

### 🟢 `POST /auth/login` — public
Request (**JSON**, not OAuth2 form-data — see `docs/frontend/ملاحظات.md` §3.1): `{ "email": "...", "password": "..." }`

`200`:
```json
{
  "access_token": "<jwt>",
  "token_type": "bearer",
  "user": { "id": 2, "full_name": "Ahmed Ali", "email": "a@b.com", "role": "Student", "created_at": "..." }
}
```
For providers `user.provider = { "id": 1, "organization_name": "...", "is_verified": true }`.
Errors: `401 INVALID_CREDENTIALS`.

### 🟡 `GET /auth/me` — any logged-in user
Returns the same `user` object (always fresh — used to read `provider.is_verified`).

---

## 3. Student

### 🟡 `GET /students/profile` — Student
```json
{
  "user_id": 2,
  "degree_level": "Master",
  "major": "ComputerScience",
  "gpa": 3.6,
  "english_score": 7.0,
  "skills": ["Python", "SQL"],
  "extracted_cv_text": "…",
  "cv_file_name": "CV_Ahmed.pdf",
  "cv_file_size": 2411724,
  "cv_uploaded_at": "2026-11-01T12:00:00Z",
  "completion": 100
}
```
All fields nullable for a new student (`skills: []`, `extracted_cv_text: ""`).

**`completion` rule (backend computes; FE only displays):** degree 20 + major 20 + gpa 20 + english 10 + skills 10 + CV 20 = 100.
**"Ready to apply" rule:** `degree_level`, `gpa` and a CV must exist (this is what `POST /applications/apply` enforces).

### 🟡 `PUT /students/profile` — Student
Request: `{ "degree_level", "major", "gpa", "english_score" (nullable), "skills": [string, max 30] }` — `degree_level`, `major`, `gpa` required; `gpa` 0–4.
Returns the same shape as `GET /students/profile`. `422` with field `gpa` on invalid range.

### 🟢 `POST /students/cv-upload` — Student
`multipart/form-data`, field **`file`**. PDF only, max **5 MB** (validate extension **and** magic bytes `%PDF`).
Backend extracts text (PyMuPDF), extracts skills (NLP), saves the file, updates the profile.

`200`:
```json
{
  "cv_file_name": "CV.pdf", "cv_file_size": 2411724, "cv_uploaded_at": "...",
  "extracted_cv_text": "...", "skills": ["Python", "SQL"], "completion": 100
}
```
Errors: `415 INVALID_FILE_TYPE`, `413 FILE_TOO_LARGE`, `422 SCANNED_PDF` (no text → ask for a text PDF, or add OCR).
The FE shows an upload progress bar (XHR progress), so please don't buffer-then-respond with huge delay.

### 🟢 `GET /students/recommendations` — Student
Query: `page`, `page_size`. Returns **only eligible scholarships** (hard filter: GPA ≥ min and degree matches), **sorted by `match.match_score` desc**. Items = *scholarship object with `match`* (§4.1).

### 🟡 `GET /students/applications` — Student
```json
{ "items": [
  { "id": 1, "scholarship_id": 1, "scholarship_title": "…", "provider_name": "…", "country": "UK",
    "ai_match_score": 92.4, "status": "Shortlisted", "applied_at": "…", "deadline": "…" }
], "total": 1 }
```
Newest first. Only the caller's applications.

### 🟡 Saved scholarships (favorites) — Student *(optional; needs a new table `SavedScholarships(UserID, ScholarshipID)`)*
- `GET /students/saved-scholarships` → `{ "items": [scholarship+match], "total": n }`
- `POST /students/saved-scholarships/{scholarship_id}` → `201 { "scholarship_id": 3, "is_saved": true }`
- `DELETE /students/saved-scholarships/{scholarship_id}` → `204`

> If the team decides to skip favorites: tell us and we remove the button + tab (small change).

---

## 4. Scholarships

### 4.1 Scholarship object (all list/detail responses)
```json
{
  "id": 1,
  "provider_id": 1,
  "provider_name": "Chevening",
  "provider_verified": true,
  "title": "…",
  "description": "…",
  "country": "UK",
  "target_degree": "Master",
  "required_major": "Any",
  "min_gpa": 3.0,
  "funding_type": "Full",
  "funding_percentage": 100,
  "requirements_text": "line 1\nline 2\nline 3",
  "deadline": "2027-01-30T23:59:00Z",
  "is_active": true,
  "review_status": "Approved",
  "created_at": "…",
  "applicants_count": 4,

  "match": { … },          // ONLY when the caller is a Student
  "is_saved": false,       // ONLY when the caller is a Student
  "application": null      // ONLY when the caller is a Student: null or { "id", "status", "applied_at" }
}
```
- `requirements_text`: one requirement per line (`\n`) — the FE renders each line as a bullet.
- `funding_percentage`: 100 for `Full`; e.g. 75 for `Partial` (nullable).

**`match` object (explainable matching — show reasons, not just a number):**
```json
{
  "match_score": 92.4,          // null when the profile is incomplete
  "gpa_score": 30,              // 0..30
  "similarity_score": 62.4,     // 0..70   (match_score = gpa_score + similarity_score, max 100)
  "is_eligible": true,          // passes the hard filter (GPA ≥ min && degree matches)
  "reasons":    [ { "code": "GPA_OK", "params": { "gpa": 3.6, "min": 3.0 } } ],
  "weaknesses": [ { "code": "SKILLS_MISSING", "params": { "skills": "research, management" } } ]
}
```
`reasons` / `weaknesses` are **structured codes + params**, NOT sentences, so the FE can translate them:

| `code` | `params` | Meaning |
|---|---|---|
| `GPA_OK` | `gpa`, `min` | GPA meets the minimum |
| `GPA_BELOW_MIN` | `gpa`, `min` | below minimum (score = gpa/min × 20) |
| `DEGREE_OK` | `degree` | degree level matches |
| `DEGREE_MISMATCH` | `degree` | scholarship is for another degree |
| `MAJOR_OK` | `major` | major matches `required_major` |
| `SKILLS_MATCHED` | `skills` (comma list) | strong overlap |
| `SKILLS_MISSING` | `skills` (comma list) | required skills not found in the CV |
| `PROFILE_INCOMPLETE` | – | no GPA/degree/CV yet (then `match_score = null`) |

Score colors in the UI: `≥ 80` green · `60–79` orange · `< 60` red (constants in `js/config.js → MATCH_THRESHOLDS`).

### 🟢 `GET /scholarships` — public (optional token → adds `match` for students)
Only returns `is_active = true` **and** `review_status = Approved`.

| Query | Notes |
|---|---|
| `q` | text search in title/description/provider name |
| `country` | single code |
| `degree` | **repeatable**: `?degree=Master&degree=PhD` |
| `funding` | **repeatable** |
| `major` | scholarships whose `required_major` equals it **or is `Any`** |
| `sort` | `newest` (default) · `deadline` (soonest first) · `match` (students only) |
| `page`, `page_size` | §1.3 |

### 🟡 `GET /scholarships/{id}` — public (optional token)
Scholarship object. Hidden ones (not active / not approved) return `404` unless the caller is the owner provider or an Admin.

### 🟢 `POST /scholarships` — Provider (verified only)
Request:
```json
{
  "title": "…", "country": "UK", "target_degree": "Master", "required_major": "Any", "min_gpa": 3.0,
  "funding_type": "Full", "description": "…", "requirements_text": "…", "deadline": "2027-03-01T23:59:00Z"
}
```
Required: all except `description`. `201` → scholarship object with `review_status: "Pending"` (**new scholarships wait for admin approval**).
Errors: `403 PROVIDER_NOT_VERIFIED`, `422`.
The current backend uses a deterministic keyword overlap baseline and stores no embedding. If a trained model or vector store is added later, keep this response shape and continue computing scores on the backend.

### 🟡 `PATCH /scholarships/{id}` — Provider (owner only)
Partial update of the fields above (+ `is_active`). `403 FORBIDDEN` if not the owner. The current keyword matcher reads scholarship text when scoring; a future embedding service would refresh its stored vector when text changes.

### 🟡 `DELETE /scholarships/{id}` — Provider (owner only)
`204`. **Recommended: soft delete** (`is_active=false`, hidden from the provider list) to keep application history.

### 🟡 `GET /scholarships/{id}/applicants` — Provider (owner) · Admin
Query: `status` (optional filter). **Server sorts by `ai_match_score` desc.**
```json
{
  "scholarship": { "id": 1, "title": "…", "deadline": "…" },
  "counts": { "Pending": 1, "Shortlisted": 1, "Accepted": 1, "Rejected": 0 },
  "items": [
    { "application_id": 1, "student_user_id": 2, "full_name": "…", "email": "…", "gpa": 3.6, "major": "ComputerScience",
      "english_score": 7.0, "ai_match_score": 92.4, "status": "Shortlisted", "applied_at": "…", "statement_of_purpose": "…" }
  ],
  "total": 4
}
```
> The PDF lists `GET /providers/{id}/applicants` (all applicants of a provider). The screen needs **per scholarship**, so we use this path instead. Keep both if you like.

---

## 5. Applications

### 🟢 `POST /applications/apply` — Student
Request: `{ "scholarship_id": 5, "statement_of_purpose": "≥ 50 chars, ≤ 2000" }`
Backend: take student from token → check profile ready → check deadline → check duplicate → **compute `ai_match_score`** and save it with the application (`Status = Pending`).
`201`:
```json
{ "id": 8, "scholarship_id": 5, "student_user_id": 2, "ai_match_score": 65.1, "statement_of_purpose": "…", "status": "Pending", "applied_at": "…" }
```
Errors: `400 PROFILE_INCOMPLETE | DEADLINE_PASSED`, `404`, `409 ALREADY_APPLIED`, `422` (field `statement_of_purpose`).

### 🟢 `PATCH /applications/{id}/status` — Provider (owner of the scholarship)
Request: `{ "status": "Accepted" }` (any of the 4 values; the UI offers Accept / Shortlist / Reject).
`200` → the application. `403` if the scholarship belongs to another provider.

---

## 6. Provider

### 🟡 `GET /providers/me/scholarships` — Provider
`{ "items": [scholarship objects incl. applicants_count & review_status], "total": n }` — all of the provider's scholarships (including pending/closed), newest first, excluding soft-deleted.

### 🟡 `GET /providers/me/stats` — Provider
```json
{ "scholarships_count": 3, "applicants_count": 5, "shortlisted_count": 1, "accepted_count": 1 }
```

---

## 7. Admin

### 🟡 `GET /admin/stats`
```json
{
  "students_count": 5, "providers_count": 7, "verified_providers_count": 5, "pending_providers_count": 2,
  "scholarships_count": 8, "pending_scholarships_count": 1, "applications_count": 8,
  "monthly_applications": [ { "month": "2026-11", "count": 410 } ],
  "match_distribution": { "high": 4, "medium": 4, "low": 0 }
}
```
`monthly_applications`: last 6 months, oldest → newest. `match_distribution`: counts of applications by score band (≥80 / 60–79 / <60).

### 🟡 `GET /admin/providers?verified=false`
`{ "items": [ { "id", "user_id", "organization_name", "country", "official_website", "is_verified", "email", "created_at", "scholarships_count" } ], "total": n }`

### 🟢 `PATCH /admin/providers/{id}/verify`
Request `{ "is_verified": true }` → `200` provider. (The PDF has this as `POST …/verify`; either is fine — tell us which.)

### 🟡 `GET /admin/scholarships?review=Pending` and `PATCH /admin/scholarships/{id}/review`
List → `{ "items": [scholarship objects], "total": n }`. Review request `{ "review_status": "Approved" | "Rejected" }` → scholarship object.

---

## 8. Endpoint ↔ screen matrix

| Endpoint | Screens that call it |
|---|---|
| `POST /auth/register`, `POST /auth/login` | `auth.html` |
| `GET /auth/me` | `provider-dashboard.html`, `add-scholarship.html` |
| `GET/PUT /students/profile`, `POST /students/cv-upload` | `student-profile.html`, `student-dashboard.html` |
| `GET /students/recommendations`, `/applications`, `/saved-scholarships` | `student-dashboard.html` |
| `GET /scholarships` | `index.html`, `scholarships.html`, `scholarship.html` (similar) |
| `GET /public/stats` | `index.html` |
| `GET /scholarships/{id}` | `scholarship.html`, `add-scholarship.html` (edit) |
| `POST/PATCH/DELETE /scholarships…` | `add-scholarship.html`, `provider-dashboard.html` |
| `GET /scholarships/{id}/applicants` | `applicants.html` |
| `POST /applications/apply` | `scholarship.html` |
| `PATCH /applications/{id}/status` | `applicants.html` |
| `GET /providers/me/*` | `provider-dashboard.html` |
| `GET /admin/*`, `PATCH /admin/*` | `admin-dashboard.html` |

## 9. Security checklist for the backend (the FE relies on these)
- [x] Every protected route checks the role via a Dependency (`Student` / `Provider` / `Admin`).
- [x] `student_id` / `provider_id` always come from the JWT.
- [x] Provider can only read/modify **their own** scholarships/applicants (403 otherwise).
- [x] CV upload: PDF only (check magic bytes), ≤ 5 MB, random stored file name.
- [x] Passwords hashed with Bcrypt; login rate-limited (`429 RATE_LIMITED`).
- [x] CORS allows only the frontend origin(s) and the `Authorization` header (not needed when using the nginx proxy — see `DOCKER.md`).
