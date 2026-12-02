# Docker

The frontend is static files served by **nginx**. No build step, so the image builds in seconds.

## Run it
```powershell
docker compose up -d          # build + start   →  http://localhost:8080
docker compose logs -f        # see the "[env] ..." line printed at start
docker compose down           # stop
docker compose up -d --build  # rebuild after changing code
```
It starts in **mock mode** (fake data, no backend needed). Demo accounts are on the login page.

## Settings (environment variables)
Put them in a `.env` file next to `docker-compose.yml` or export them before `docker compose up`.

| Variable | Default | Meaning |
|---|---|---|
| `FRONTEND_PORT` | `8080` | host port |
| `USE_MOCK` | `true` | `true` = fake data in the browser; `false` = call the real backend |
| `DEMO_LOGIN` | `true` | show the demo-account buttons (only in mock mode) |
| `BACKEND_URL` | _(empty)_ | e.g. `http://backend:8000` → nginx **proxies `/api/` to the backend** (browser uses `/api/v1`, no CORS) |
| `API_BASE_URL` | _(empty)_ | e.g. `http://localhost:8000/api/v1` → browser calls the backend directly (backend needs CORS). Ignored when `BACKEND_URL` is set unless you override it |

At container start `docker/40-generate-env-js.sh` writes `js/env.js` from these variables — **one image works in every mode**.

### Examples
```text
# .env — real backend through the proxy (recommended)
USE_MOCK=false
DEMO_LOGIN=false
BACKEND_URL=http://backend:8000

# .env — real backend running on your host (not in compose), direct calls
USE_MOCK=false
API_BASE_URL=http://localhost:8000/api/v1
```
If the backend runs on the host machine and the FE in Docker with the proxy, use `BACKEND_URL=http://host.docker.internal:8000`.

## Adding the backend to the same compose
`docker-compose.yml` contains a commented `backend` + `db` block. Uncomment it, point `build:` to the backend folder, keep the service name **`backend`**, and set `BACKEND_URL=http://backend:8000`. Remember `client_max_body_size 6m` is already set in the proxy for CV uploads.

## What's inside
| File | Role |
|---|---|
| `Dockerfile` | `nginx:1.27-alpine` + copies the pages; healthcheck on `/healthz` |
| `docker/nginx.conf` | gzip, security headers, cache rules (`env.js` never cached, HTML revalidated), optional `/api/` proxy include |
| `docker/40-generate-env-js.sh` | startup script: writes `env.js` and the proxy snippet |
| `.dockerignore` | keeps docs/tools out of the image |

## Troubleshooting
| Symptom | Fix |
|---|---|
| Port 8080 busy | `FRONTEND_PORT=8081` |
| Changed code but nothing changed | `docker compose up -d --build`, then hard refresh (Ctrl+F5) |
| Page loads but still shows fake data | `USE_MOCK` is still `true`; check `docker compose logs` → `[env] USE_MOCK=...` and `http://localhost:8080/js/env.js` |
| `502 Bad Gateway` on `/api/...` | backend not reachable from the container; check `BACKEND_URL` and that the backend service is running |
| CORS error in the browser console | you are using `API_BASE_URL` (direct) → add CORS in FastAPI, or switch to `BACKEND_URL` (proxy) |
| Reset the fake data | DevTools → Application → Local Storage → delete `ssp.mockDb` |
| `exec ... no such file` at start (Windows) | the `.sh` file got CRLF line endings; `.gitattributes` forces LF — re-checkout the file |
