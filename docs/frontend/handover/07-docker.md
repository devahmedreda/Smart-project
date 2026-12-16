# Handover 07 — Docker

## What was done
- `Dockerfile` (nginx alpine, static files), `docker-compose.yml`, `docker/nginx.conf`, `docker/40-generate-env-js.sh`, `.dockerignore`, `.gitattributes` (LF for the shell script).
- **Runtime config by environment variables** (`USE_MOCK`, `DEMO_LOGIN`, `API_BASE_URL`, `BACKEND_URL`) → one image for mock / direct / proxy modes.
- Optional nginx reverse proxy `/api/` → backend (no CORS needed). Healthcheck on `/healthz`.
- Tested: build, start, `healthy` status, env generation in 3 modes (default, proxy, special characters in values), `nginx -t`.

## Files
`Dockerfile docker-compose.yml .dockerignore .gitattributes docker/*` · `docs/frontend/DOCKER.md`

## How to try it
```powershell
docker compose up -d        # http://localhost:8080
docker compose ps           # STATUS: healthy
```

## Needs from the backend
1. Uncomment/add the `backend` (and `db`) service in `docker-compose.yml`, keep the name `backend`.
2. Set `USE_MOCK=false` and `BACKEND_URL=http://backend:8000` in `.env`.
3. Serve the API under `/api/v1/...` (the proxy forwards the path unchanged).

## Known issues / notes
- Pages are copied into the image at build time → after code changes run `docker compose up -d --build`.
- A new `.html` page must be added to the `COPY` line in the `Dockerfile`.
- Google Fonts needs internet; self-host the font for offline demos.

## Next
Handover 08 — QA & polish.
