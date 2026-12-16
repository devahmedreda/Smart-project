# Platform architecture

## Stack

- **Frontend:** HTML5, CSS3, vanilla JavaScript ES modules, and Fetch API. There is no bundler or build step.
- **Backend:** FastAPI with Pydantic request validation and SQLAlchemy data access.
- **Database:** SQLite by default; another SQLAlchemy URL, including SQL Server with ODBC Driver 18, can be configured.
- **CV processing:** PyMuPDF extracts selectable PDF text; a local term list identifies skills.
- **Runtime:** Docker Compose runs the frontend/nginx and the API; SQLite and CVs live in a persistent Docker volume.

## Request and data flow

```mermaid
flowchart LR
  Browser[HTML page and page module] --> Api[Frontend js/api.js]
  Api -->|USE_MOCK true| Mock[Browser mock and localStorage]
  Api -->|USE_MOCK false| Nginx[nginx /api proxy]
  Nginx --> FastAPI[FastAPI route and validation]
  FastAPI --> Auth[JWT and role or ownership checks]
  FastAPI --> Service[Matching, CV extraction, response shaping]
  FastAPI --> ORM[SQLAlchemy models and session]
  ORM --> DB[(SQLite or configured SQL database)]
  Service --> Disk[(Private CV files)]
  ORM --> FastAPI
  FastAPI --> Browser
```

`js/api.js` is the only frontend module that sends requests. In real mode, the API validates the request, loads the current user from a signed JWT when required, checks the role and resource ownership, performs the database operation, then returns JSON matching `docs/API_CONTRACT.md`. Mock mode returns similar shapes from `js/mocks/server.js` and persists demo state in browser storage.

## Backend modules

| Path | Responsibility |
|---|---|
| `backend/app/main.py` | FastAPI app, CORS, startup schema/seed, health endpoints, router registration |
| `backend/app/config.py` | Environment settings, token lifetime, database and upload paths |
| `backend/app/database.py` | SQLAlchemy engine, shared declarative base, DB session dependency |
| `backend/app/models.py` | Persistent tables, constraints, and indexes |
| `backend/app/schemas.py` | Input fields, enum values, bounds, and validation |
| `backend/app/security.py` | bcrypt password hashing, signed JWTs, auth and role dependencies |
| `backend/app/services.py` | Public serializers, profile completion, matching, CV text and skill extraction |
| `backend/app/seed.py` | Local demo accounts and records, added only to an empty database |
| `backend/app/routers/auth.py` | Registration, login, current user, login throttling |
| `backend/app/routers/students.py` | Academic profile, CV upload, recommendations, saved items, applications list |
| `backend/app/routers/scholarships.py` | Public search, provider publishing/editing, and applicant lists |
| `backend/app/routers/workflows.py` | Applying, status changes, provider dashboard, and admin operations |

## Data model

```mermaid
erDiagram
  USERS ||--o| STUDENT_PROFILES : has
  USERS ||--o| PROVIDERS : represents
  PROVIDERS ||--o{ SCHOLARSHIPS : publishes
  USERS ||--o{ APPLICATIONS : submits
  SCHOLARSHIPS ||--o{ APPLICATIONS : receives
  APPLICATIONS ||--o{ APPLICATION_STATUS_HISTORY : records
  USERS ||--o{ APPLICATION_STATUS_HISTORY : changes
  USERS ||--o{ SAVED_SCHOLARSHIPS : saves
  SCHOLARSHIPS ||--o{ SAVED_SCHOLARSHIPS : is_saved
```

- `users`: name, unique email, bcrypt password hash, role, creation time.
- `student_profiles`: one row per student for degree, major, GPA, English score, skills, extracted CV text, original display name, file size/time, and private random storage name.
- `providers`: one row per provider account for organization, country, website, and admin verification.
- `scholarships`: provider owner, title and eligibility fields, funding, deadline, active flag, admin review status, and soft-delete flag.
- `applications`: student and scholarship foreign keys, unique student/scholarship pair, saved match score, statement, status, and submission time.
- `application_status_history`: append-only status events with the old/new status, actor when known, optional note, and timestamp. New submissions create the initial event; provider decisions add a new event.
- `saved_scholarships`: composite user/scholarship key for favorites.

The relationships and constraints are declared in SQLAlchemy models. The app creates missing tables on startup and adds a one-time status snapshot for older applications that do not yet have history. This is an additive upgrade; the app does not currently run versioned schema migrations, so back up data before changing existing table layouts.

Database deliverables generated from the running model definitions are in [`backend/artifacts/database/`](../../backend/artifacts/database/): a schema-only SQLite database, its SQL DDL, the ERD image, and table screenshots.

## Main user flows

1. A student registers. The API hashes the password and creates an empty student profile.
2. The student updates academic fields and uploads a text PDF. The API checks type, size, and PDF signature, extracts text and known skills, then saves the file under a random private name.
3. Scholarship search returns only active and approved entries. For a logged-in student, the API adds `match`, `is_saved`, and `application` fields.
4. Recommendations hard-filter for degree and minimum GPA, then order eligible scholarships by score.
5. The student applies. The API verifies profile readiness, deadline, and duplicate constraints, calculates a score, and saves a pending application.
6. The scholarship owner reviews applicants and changes their application status. Each actual change is saved to `application_status_history`. Admins verify providers and approve or reject scholarships.

## Match score

The backend returns 0–100 points split into GPA (up to 30) and profile-to-scholarship text overlap (up to 70), plus translated reason codes. GPA meeting the stated minimum earns 30 points; below-minimum GPA receives a smaller partial score. The text score compares a list of known skill phrases in the student's CV/profile against scholarship text. Eligibility is separate: GPA must meet the minimum and degree must match. An incomplete profile returns a null total score.

This is a deterministic, explainable prototype. It does **not** use a trained AI model, embeddings, ChromaDB, external service, or OCR. A scanned/image-only PDF returns `SCANNED_PDF` so the student can upload a selectable-text PDF.

## Security boundaries

- Passwords are never stored in plain text in the database.
- JWTs are signed with `SECRET_KEY`; role is rechecked against the database.
- Every protected request checks the required role. Provider actions also check that the scholarship belongs to that provider.
- The client never supplies the student/provider identity used for an action.
- CV files are size-limited, signature-checked, randomized on disk, and are not served as public assets.
- The frontend's role guard improves navigation only; authorization is enforced by the API.
- Compose uses nginx as a same-origin API proxy. Direct browser-to-API mode uses the configured CORS origins.

## Related project areas

- `css/` holds tokens, shared page layout, components, and page-specific styling.
- `js/components/` builds shared navigation and cards; `js/pages/` contains each screen's behavior.
- `js/i18n/` contains Arabic and English interface strings; `js/mocks/` implements the browser-only demo.
- `docs/API_CONTRACT.md` is the shared frontend/backend response contract. `docs/شرح-المشروع.md` explains the complete project in Arabic.
