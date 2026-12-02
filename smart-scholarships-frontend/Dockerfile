# ---------------------------------------------------------------------------
# Frontend image: static files served by nginx.
# There is NO build step (vanilla HTML/CSS/JS), so the image is tiny and builds in seconds.
# Runtime settings (USE_MOCK, API_BASE_URL, ...) are injected at container start,
# so ONE image works for mock mode, local backend and production.
# ---------------------------------------------------------------------------
FROM nginx:1.27-alpine

# Static site
COPY index.html scholarships.html scholarship.html auth.html student-profile.html \
     student-dashboard.html provider-dashboard.html add-scholarship.html applicants.html \
     admin-dashboard.html /usr/share/nginx/html/
COPY css/    /usr/share/nginx/html/css/
COPY js/     /usr/share/nginx/html/js/
COPY assets/ /usr/share/nginx/html/assets/

# nginx config + startup script (the official image runs every *.sh in /docker-entrypoint.d/ before nginx starts)
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY docker/40-generate-env-js.sh /docker-entrypoint.d/40-generate-env-js.sh
RUN chmod +x /docker-entrypoint.d/40-generate-env-js.sh && mkdir -p /etc/nginx/snippets

# Defaults — override with `environment:` in docker-compose.yml or `docker run -e`
ENV USE_MOCK=true \
    DEMO_LOGIN=true \
    API_BASE_URL="" \
    BACKEND_URL=""

EXPOSE 80
HEALTHCHECK --interval=15s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1/healthz || exit 1
