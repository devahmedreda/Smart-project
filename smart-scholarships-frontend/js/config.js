/**
 * App configuration. Values that change per environment come from window.__ENV__ (js/env.js);
 * everything else is a constant shared by the whole app.
 */
const env = window.__ENV__ || {};

export const CONFIG = Object.freeze({
  /** Base URL of the FastAPI backend, including the /api/v1 prefix. */
  API_BASE_URL: String(env.API_BASE_URL || "http://localhost:8000/api/v1").replace(/\/+$/, ""),

  /** true → api.js answers every call from js/mocks (no backend needed). */
  USE_MOCK: env.USE_MOCK !== false && env.USE_MOCK !== "false",

  /** Shows the "demo login" buttons on auth.html. Turn off for the final demo. */
  DEMO_LOGIN: env.DEMO_LOGIN !== false && env.DEMO_LOGIN !== "false",

  /** Fake network latency for mock mode, so loading states are visible. */
  MOCK_DELAY_MS: 350,

  /** Request timeout for real API calls. */
  REQUEST_TIMEOUT_MS: 20000,

  /** CV upload rules — must match the backend validation. */
  CV_MAX_SIZE_MB: 5,
  CV_ACCEPTED_TYPES: ["application/pdf"],

  /** Match score color thresholds (>= high → green, >= medium → orange, else red). */
  MATCH_THRESHOLDS: { high: 80, medium: 60 },

  /** GPA scale used across the app (design uses 4.0). */
  GPA_MAX: 4,

  PAGE_SIZE: 9,

  /** localStorage keys — prefixed to avoid collisions. */
  STORAGE_KEYS: Object.freeze({
    token: "ssp.token",
    user: "ssp.user",
    lang: "ssp.lang",
    mockDb: "ssp.mockDb",
  }),
});

/** Enum values — MUST be identical to the backend (see docs/frontend/API_CONTRACT.md §Enums). */
export const ROLES = Object.freeze({ STUDENT: "Student", PROVIDER: "Provider", ADMIN: "Admin" });

export const APPLICATION_STATUS = Object.freeze({
  PENDING: "Pending",
  SHORTLISTED: "Shortlisted",
  ACCEPTED: "Accepted",
  REJECTED: "Rejected",
});

export const DEGREES = Object.freeze(["Bachelor", "Master", "PhD"]);
export const FUNDING_TYPES = Object.freeze(["Full", "Partial"]);
export const REVIEW_STATUS = Object.freeze({ PENDING: "Pending", APPROVED: "Approved", REJECTED: "Rejected" });

/** Countries offered in filters / forms (ISO-like codes → translated in i18n "country.*"). */
export const COUNTRIES = Object.freeze(["UK", "DE", "US", "CA", "FR", "NL", "JP", "TR", "HU", "AU", "EU"]);

/** Majors offered in filters / forms (translated in i18n "major.*"). */
export const MAJORS = Object.freeze([
  "ComputerScience",
  "ArtificialIntelligence",
  "DataScience",
  "Engineering",
  "BusinessAdministration",
  "PublicPolicy",
  "Medicine",
  "Any",
]);

/** Where each role lands after login. */
export const HOME_BY_ROLE = Object.freeze({
  [ROLES.STUDENT]: "student-dashboard.html",
  [ROLES.PROVIDER]: "provider-dashboard.html",
  [ROLES.ADMIN]: "admin-dashboard.html",
});
