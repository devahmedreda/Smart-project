# Smart International Scholarships Platform

منصة للمنح الدولية. الواجهة HTML5 + CSS3 + JavaScript (ES modules)، والـ API مبني بـ FastAPI، والبيانات تحفظ في SQLite افتراضيًا.

Students upload a CV, get scholarships ranked by an explainable profile match score, and apply; providers publish scholarships and screen applicants ranked by score; admins verify providers and review scholarships.

## Quick start (Docker)
```powershell
docker compose up --build -d  # → http://localhost:8080
```
Compose starts the real API and database by default. First startup creates the database and development demo accounts. Open `http://localhost:8000/docs` to see the API reference.

To use the browser-only mock instead, set `USE_MOCK=true` and `DEMO_LOGIN=true` in `.env`. The mock remains available for demos without API calls.

Without Docker: start the backend from `../backend` using `uvicorn app.main:app --reload`, then serve this folder with any static server (VS Code *Live Server*; ES modules don't run from `file://`). Backend setup and database notes are in [docs/شرح-المشروع.md](docs/شرح-المشروع.md).

## Development demo accounts
| Role | Email | Password |
|---|---|---|
| Student | `ahmed@student.test` | `Student@1234` |
| Provider (verified) | `chevening@provider.test` | `Provider@1234` |
| Provider (not verified) | `pending@provider.test` | `Provider@1234` |
| Admin | `admin@smart.test` | `Admin@1234` |

These are development-only accounts. Disable seed data and set a private random secret for a deployment.

## Run the backend by itself

From PowerShell:
```text
cd ..\backend
Copy-Item .env.example .env
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload
```
The default local database file is `backend/data/scholarships.db`. Set environment variables as described in [backend/.env.example](../backend/.env.example) when you need a different database or frontend origin.

## Pages
`index` · `scholarships` · `scholarship?id=` · `auth` · `student-profile` · `student-dashboard` · `provider-dashboard` · `add-scholarship` · `applicants?scholarshipId=` · `admin-dashboard` — see [docs/PAGES.md](docs/PAGES.md).

## Documentation
| Doc | For |
|---|---|
| [docs/API_CONTRACT.md](docs/API_CONTRACT.md) | **Backend** — every endpoint, JSON shapes, error codes |
| [docs/شرح-المشروع.md](docs/شرح-المشروع.md) | **الفريق والمناقشة** — شرح عربي للواجهة والـBackend والداتا والتشغيل |
| [docs/شرح-المسارات/README.md](docs/شرح-المسارات/README.md) | شرح عربي مستقل لكل مسار تنفيذ، مع الرسومات ولقطات قاعدة البيانات |
| [docs/BACKEND_HANDOVER.md](docs/BACKEND_HANDOVER.md) | API implementation, database configuration, and integration notes |
| [docs/ملاحظات.md](docs/ملاحظات.md) | **Team** — missing endpoints and decisions to agree on |
| [docs/handover/](docs/handover/README.md) | One handover file per delivery step |
| [docs/PAGES.md](docs/PAGES.md) | What each screen does and which APIs it calls |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Structure, data flow, decisions, how to add things |
| [docs/AUTH_FLOW.md](docs/AUTH_FLOW.md) · [docs/I18N_RTL.md](docs/I18N_RTL.md) · [docs/DOCKER.md](docs/DOCKER.md) · [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md) | Auth, languages/RTL, Docker, conventions |

## Structure
```
*.html  css/  js/{api,auth,config,i18n,app}.js  js/{components,pages,mocks,utils,i18n}/  assets/  docker/  tools/  docs/
```

## Checks
```powershell
docker run --rm -v "${PWD}:/app" -w /app node:22-alpine node tools/check-i18n.mjs
```
