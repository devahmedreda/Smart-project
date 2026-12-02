/*
 * Runtime environment.
 * - Local development: edit the values below.
 * - Docker: this file is REGENERATED at container start from env vars
 *   (see docker/40-generate-env-js.sh), so don't rely on edits inside the image.
 *
 * Loaded as a classic <script> (not a module) BEFORE any module, so it is
 * available synchronously as window.__ENV__.
 */
window.__ENV__ = {
  API_BASE_URL: "http://localhost:8000/api/v1",
  USE_MOCK: true,
  DEMO_LOGIN: true
};
