# Smart International Scholarships — Frontend

منصة ذكية للمنح الدولية — الواجهة الأمامية. HTML5 + CSS3 + JavaScript (ES modules) + Fetch، بدون framework وبدون build tools.

Students upload a CV, get scholarships ranked by an AI match score, and apply; providers publish scholarships and screen applicants ranked by score; admins verify providers and review scholarships.

## Quick start (Docker)
```powershell
docker compose up -d      # → http://localhost:8080
```
Starts in **mock mode** (fake data in the browser — no backend needed). Demo accounts are on the login page.

Without Docker: serve this folder with any static server (VS Code *Live Server*; ES modules don't run from `file://`).

## Demo accounts (mock mode only)
| Role | Email | Password |
|---|---|---|
| Student | `ahmed@student.test` | `Student@1234` |
| Provider (verified) | `chevening@provider.test` | `Provider@1234` |
| Provider (not verified) | `pending@provider.test` | `Provider@1234` |
| Admin | `admin@smart.test` | `Admin@1234` |

## Connect to the real backend
Create `.env` next to `docker-compose.yml`:
```text
USE_MOCK=false
DEMO_LOGIN=false
BACKEND_URL=http://backend:8000      # nginx proxies /api → backend (no CORS)
```
then `docker compose up -d`. Details: [docs/DOCKER.md](docs/DOCKER.md) and [docs/BACKEND_HANDOVER.md](docs/BACKEND_HANDOVER.md).

## Pages
`index` · `scholarships` · `scholarship?id=` · `auth` · `student-profile` · `student-dashboard` · `provider-dashboard` · `add-scholarship` · `applicants?scholarshipId=` · `admin-dashboard` — see [docs/PAGES.md](docs/PAGES.md).

## Documentation
| Doc | For |
|---|---|
| [docs/API_CONTRACT.md](docs/API_CONTRACT.md) | **Backend** — every endpoint, JSON shapes, error codes |
| [docs/BACKEND_HANDOVER.md](docs/BACKEND_HANDOVER.md) | **Backend** — integration checklist, CORS/proxy, smoke test |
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
