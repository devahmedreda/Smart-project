#!/bin/sh
# Runs at container start (before nginx). Writes /usr/share/nginx/html/js/env.js from environment variables.
set -eu

ENV_FILE=/usr/share/nginx/html/js/env.js
SNIPPET=/etc/nginx/snippets/api-proxy.conf

# Escape a value for a JS string literal.
js_escape() { printf '%s\n' "$1" | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g'; }

USE_MOCK="${USE_MOCK:-true}"
DEMO_LOGIN="${DEMO_LOGIN:-true}"
BACKEND_URL="${BACKEND_URL:-}"
API_BASE_URL="${API_BASE_URL:-}"

if [ -n "$BACKEND_URL" ]; then
  # Proxy mode: nginx forwards /api/ to the backend; the browser only sees the same origin.
  [ -n "$API_BASE_URL" ] || API_BASE_URL="/api/v1"
  cat > "$SNIPPET" <<CONF
location /api/ {
    proxy_pass ${BACKEND_URL%/};
    proxy_set_header Host \$host;
    proxy_set_header X-Real-IP \$remote_addr;
    proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto \$scheme;
    client_max_body_size 6m;   # CV upload limit (5MB + multipart overhead)
    error_page 413 = @file_too_large;
}
CONF
  echo "[env] proxying /api/ -> ${BACKEND_URL}"
else
  rm -f "$SNIPPET"
  [ -n "$API_BASE_URL" ] || API_BASE_URL="http://localhost:8000/api/v1"
fi

as_bool() { case "$1" in true|TRUE|1|yes) echo true ;; *) echo false ;; esac; }

cat > "$ENV_FILE" <<JS
/* Generated at container start by docker/40-generate-env-js.sh — do not edit. */
window.__ENV__ = {
  API_BASE_URL: "$(js_escape "$API_BASE_URL")",
  USE_MOCK: $(as_bool "$USE_MOCK"),
  DEMO_LOGIN: $(as_bool "$DEMO_LOGIN")
};
JS

echo "[env] USE_MOCK=$(as_bool "$USE_MOCK") DEMO_LOGIN=$(as_bool "$DEMO_LOGIN") API_BASE_URL=${API_BASE_URL}"
