# Backend Handover — how to connect the frontend

This is the checklist for the backend team. Read `API_CONTRACT.md` first (the endpoints), then follow the steps here.

## 0. TL;DR
1. Implement the endpoints in `API_CONTRACT.md` (🟢 = in the PDF, 🟡 = new, needed by the screens).
2. Make sure CORS (or the nginx proxy) is set up (§2).
3. Seed the demo data (§4).
4. Flip the frontend from mock to real (§3) and walk through the **smoke test** (§5).

## 1. Priority order (so the frontend can integrate early)
Matches the PDF rule *"core first: Auth → Scholarships → Matching"*.

| # | Endpoints | Unblocks screens |
|---|---|---|
| 1 | `POST /auth/register`, `POST /auth/login`, `GET /auth/me` | `auth.html`, every role guard |
| 2 | `GET /scholarships`, `GET /scholarships/{id}` | `index`, `scholarships`, `scholarship` (public part) |
| 3 | `GET/PUT /students/profile`, `POST /students/cv-upload` | `student-profile` |
| 4 | `GET /students/recommendations`, `POST /applications/apply`, `GET /students/applications` | `student-dashboard`, apply flow |
| 5 | `POST/PATCH/DELETE /scholarships`, `GET /providers/me/*` | `provider-dashboard`, `add-scholarship` |
| 6 | `GET /scholarships/{id}/applicants`, `PATCH /applications/{id}/status` | `applicants` |
| 7 | `GET /admin/*`, `PATCH /admin/*` | `admin-dashboard` |
| 8 | saved-scholarships (optional) | favorites button/tab |

Note: mock mode is all-or-nothing today (`USE_MOCK`). If you want to switch one endpoint group at a time while you are still building, ask and we will add a per-group switch (small change in `api.js`).

## 2. CORS or proxy (pick one)

**Option A — nginx proxy (recommended, no CORS at all).** In `docker-compose.yml` set `USE_MOCK=false` and `BACKEND_URL=http://backend:8000`. The browser calls `http://localhost:8080/api/v1/...` and nginx forwards it. See `DOCKER.md`.

**Option B — direct calls.** The browser calls the backend origin directly, so FastAPI needs:
```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:8080", "http://127.0.0.1:5500"],  # Docker + VS Code Live Server
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type", "Accept", "Accept-Language"],
)
```
Don't use `allow_origins=["*"]` together with credentials. The FE sends the token in a header, not cookies, so `allow_credentials` is not needed.

## 3. Switching the frontend to the real API

| How you run the FE | Change |
|---|---|
| Docker | `.env` next to `docker-compose.yml`: `USE_MOCK=false` and `BACKEND_URL=http://backend:8000` (proxy) **or** `API_BASE_URL=http://localhost:8000/api/v1` (direct) → `docker compose up -d` |
| Live Server / any static server | edit `js/env.js`: `USE_MOCK: false`, `API_BASE_URL: "http://localhost:8000/api/v1"` |

Also set `DEMO_LOGIN=false` for the final demo (hides the demo-account buttons).

## 4. Seed data the screens expect
The mock uses `js/mocks/seed.js`. Reproduce the same in SQL Server so the demo looks identical:
- 1 **Admin**, 5 **students** (one with an empty profile), 7 **providers** (5 verified, 2 not), 10 **scholarships** (one `Pending` review, one expired/inactive), 7 **applications** in all 4 statuses.
- Demo accounts used by the "demo login" buttons (only shown when `USE_MOCK=true`): `ahmed@student.test`, `chevening@provider.test`, `admin@smart.test`.
- PDF suggestion: 20 scholarships + 50 test CVs for the performance test.

## 5. Integration smoke test (do this after switching)
1. Register a new student → you land on `student-dashboard` (token saved in `localStorage` key `ssp.token`).
2. `student-profile`: fill degree/major/GPA, upload a PDF → text + skills appear, completion rises.
3. `scholarships` → open one → match ring + reasons shown → submit a statement ≥ 50 chars → status "Pending".
4. Apply again → error message (`ALREADY_APPLIED`).
5. Log in as the provider → `provider-dashboard` shows stats → open applicants → sorted by score → Accept one.
6. Log in as the student → `student-dashboard → My applications` shows the new status.
7. Log in as admin → verify a pending provider; approve a pending scholarship → it appears in the public list.
8. **Permissions:** with a student token call a provider endpoint → `403`; with provider A's token request provider B's applicants → `403`.

Open DevTools → Network: every failing call should show `{ "detail", "code" }`.

## 6. What the frontend does NOT do (so the backend must)
- **Authorization** — the FE only hides things. All role/ownership checks are the backend's job.
- **Match score** — never calculated in the browser (mock mode has a fake one for demos only).
- **Profile completion %** — computed by the backend, displayed by the FE.
- **File validation** — FE checks type/size for UX only.

## 7. Known gaps / decisions still open
See `docs/ملاحظات.md` (sections 2–3) — the team notes. Short list: login JSON vs form-data, IDs int vs UUID, TOEFL support, GPA scale, favorites table, public stats endpoint.

## 8. Contact
Frontend owner: see the project README. Open an issue or message with the **endpoint name + request/response sample**; we'll update the contract and the mock in the same PR.
