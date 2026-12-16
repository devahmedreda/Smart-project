# Backend implementation and frontend connection

The API described in [API_CONTRACT.md](API_CONTRACT.md) is implemented in the repository's `backend/` directory. The frontend's `js/mocks/server.js` remains available as a browser-only demo reference.

## Start the complete app

From this directory:

```powershell
Copy-Item .env.example .env
docker compose up --build -d
```

The Compose setup uses the real FastAPI service by default. nginx forwards `/api/v1/*` to `backend:8000`, so the browser does not need CORS for this path. The API docs are at `http://localhost:8000/docs`.

## Start only the backend

From the repository root:

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload
```

The backend creates tables on its first startup. By default it uses `backend/data/scholarships.db`; change `DATABASE_URL` for another SQLAlchemy database. To connect the frontend directly, set `API_BASE_URL=http://localhost:8000/api/v1`, `USE_MOCK=false`, and add the frontend origin to `CORS_ORIGINS`.

## Demo accounts

These seeded users are for local development only:

| Role | Email | Password |
|---|---|---|
| Student | `ahmed@student.test` | `Student@1234` |
| Verified Provider | `chevening@provider.test` | `Provider@1234` |
| Unverified Provider | `pending@provider.test` | `Provider@1234` |
| Admin | `admin@smart.test` | `Admin@1234` |

`SEED_DEMO_DATA` adds the set once, only to an empty database. Set it to `false` outside local development.

For an empty production database, create the first administrator from the backend CLI: `python -m app.bootstrap_admin --email admin@your-domain.example --name "Platform Administrator"`. It prompts for the password and does not expose admin registration in the public API.

## Implementation notes

- FastAPI routers are split into authentication, student, scholarship, application/provider/admin modules under `backend/app/routers/`.
- All protected actions read the account from a signed bearer JWT, then enforce the role and the provider's ownership in the API.
- CV files are checked for the `.pdf` extension, size, and `%PDF` signature. Extracted text and detected skills go to the student profile; the private file is stored under a random name.
- Match scores use a readable keyword overlap baseline and GPA points. This is an explainable prototype and does not call a trained model or ChromaDB. The score and reasons are computed on the backend, never trusted from the browser.
- The default SQLite database is stored in Docker's `scholarship-data` volume. SQL Server can be selected with a SQLAlchemy URL and Microsoft ODBC Driver 18.
- For the full explanation of the API, data model, frontend, and request flow, see [شرح-المشروع.md](شرح-المشروع.md).

## Contract changes

The endpoint paths and payloads follow `API_CONTRACT.md`. If a UI change needs a new field or endpoint, update the contract and the corresponding backend route and mock together. The backend currently supports the optional saved-scholarship endpoints as well.
