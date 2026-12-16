/**
 * The ONLY file that talks to the backend.
 *
 * Every endpoint the UI uses is listed in the `api` object at the bottom — that list
 * mirrors docs/frontend/API_CONTRACT.md one-to-one. When the backend changes a path or a payload,
 * change it here (and in the contract), not in the pages.
 *
 * Mock mode (CONFIG.USE_MOCK): requests are answered by js/mocks/server.js with the
 * exact same shapes, and go through the same response/error handling below.
 */
import { CONFIG } from "./config.js";
import { getToken, clearSession, redirectToLogin } from "./auth.js";
import { getLang } from "./i18n.js";

/** Normalized error thrown by every API call. */
export class ApiError extends Error {
  /**
   * @param {number} status  HTTP status (0 = network error)
   * @param {string} code    stable machine code, e.g. "EMAIL_EXISTS" (see contract §Errors)
   * @param {string} message human message from the backend (may be technical)
   * @param {object} [fields] field → message, from FastAPI 422 validation errors
   */
  constructor(status, code, message, fields = {}) {
    super(message || code);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

const STATUS_CODES = {
  400: "BAD_REQUEST",
  401: "UNAUTHORIZED",
  403: "FORBIDDEN",
  404: "NOT_FOUND",
  409: "CONFLICT",
  413: "FILE_TOO_LARGE",
  415: "INVALID_FILE_TYPE",
  422: "VALIDATION_ERROR",
  429: "RATE_LIMITED",
  500: "SERVER_ERROR",
};

/** Builds a URL with query params; skips empty values, repeats arrays (?degree=A&degree=B). */
function buildUrl(path, query) {
  const params = new URLSearchParams();
  Object.entries(query || {}).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;
    if (Array.isArray(value)) value.forEach((v) => v !== "" && params.append(key, v));
    else params.append(key, value);
  });
  const qs = params.toString();
  return `${path}${qs ? `?${qs}` : ""}`;
}

/** Converts a FastAPI error body into an ApiError. Handles {detail: "..."} and 422 {detail: [...]} */
function toApiError(status, body) {
  const detail = body?.detail;
  const fields = {};
  let message = "";

  if (Array.isArray(detail)) {
    detail.forEach((item) => {
      const field = Array.isArray(item.loc) ? item.loc[item.loc.length - 1] : "form";
      fields[field] = item.msg;
    });
    message = detail.map((d) => d.msg).join(" · ");
  } else if (typeof detail === "string") {
    message = detail;
  } else if (typeof body?.message === "string") {
    message = body.message;
  }

  const code = body?.code || STATUS_CODES[status] || (status >= 500 ? "SERVER_ERROR" : "UNKNOWN_ERROR");
  return new ApiError(status, code, message, fields);
}

/** Common handling for real and mocked responses. */
function handleResult(status, body, { auth }) {
  if (status >= 200 && status < 300) return body;

  const error = toApiError(status, body);
  // Expired / invalid token on a protected call → logout + go to login.
  if (status === 401 && auth) {
    clearSession();
    redirectToLogin();
  }
  throw error;
}

async function parseBody(response) {
  if (response.status === 204) return null;
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return { detail: text };
  }
}

/**
 * Low-level request.
 * @param {"GET"|"POST"|"PUT"|"PATCH"|"DELETE"} method
 * @param {string} path  path after API_BASE_URL, e.g. "/scholarships"
 * @param {{query?:object, body?:object, formData?:FormData, auth?:boolean, onProgress?:(pct:number)=>void}} [options]
 *        auth=true → sends the Bearer token (default true; public calls still send it if present)
 */
export async function request(method, path, options = {}) {
  const { query, body, formData, auth = true, onProgress } = options;
  const url = buildUrl(path, query);
  const token = getToken();

  if (CONFIG.USE_MOCK) {
    const { handleMockRequest } = await import("./mocks/server.js");
    const result = await handleMockRequest({ method, url, body, formData, token, onProgress });
    return handleResult(result.status, result.body, { auth: auth && Boolean(token) });
  }

  const headers = { Accept: "application/json", "Accept-Language": getLang() };
  if (token) headers.Authorization = `Bearer ${token}`;

  // File upload with progress → XMLHttpRequest (fetch has no upload-progress event).
  if (formData && onProgress) {
    const { status, body: resBody } = await xhrUpload(method, CONFIG.API_BASE_URL + url, formData, headers, onProgress);
    return handleResult(status, resBody, { auth: auth && Boolean(token) });
  }

  if (body !== undefined && !formData) headers["Content-Type"] = "application/json";

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CONFIG.REQUEST_TIMEOUT_MS);

  let response;
  try {
    response = await fetch(CONFIG.API_BASE_URL + url, {
      method,
      headers,
      body: formData || (body !== undefined ? JSON.stringify(body) : undefined),
      signal: controller.signal,
    });
  } catch (err) {
    const code = err.name === "AbortError" ? "TIMEOUT" : "NETWORK_ERROR";
    throw new ApiError(0, code, err.message);
  } finally {
    clearTimeout(timer);
  }

  return handleResult(response.status, await parseBody(response), { auth: auth && Boolean(token) });
}

function xhrUpload(method, url, formData, headers, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url);
    xhr.timeout = CONFIG.REQUEST_TIMEOUT_MS * 3;
    Object.entries(headers).forEach(([k, v]) => xhr.setRequestHeader(k, v));
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      let parsed = null;
      try {
        parsed = xhr.responseText ? JSON.parse(xhr.responseText) : null;
      } catch {
        parsed = { detail: xhr.responseText };
      }
      resolve({ status: xhr.status, body: parsed });
    };
    xhr.onerror = () => reject(new ApiError(0, "NETWORK_ERROR", "Network error"));
    xhr.ontimeout = () => reject(new ApiError(0, "TIMEOUT", "Request timed out"));
    xhr.send(formData);
  });
}

/* ==========================================================================
   Endpoints — keep in sync with docs/frontend/API_CONTRACT.md
   ========================================================================== */
export const api = {
  public: {
    /** GET /public/stats → live public platform counts */
    stats: () => request("GET", "/public/stats", { auth: false }),
  },

  auth: {
    /** POST /auth/register  { full_name, email, password, role, organization_name?, country?, official_website? } */
    register: (payload) => request("POST", "/auth/register", { body: payload, auth: false }),
    /** POST /auth/login  { email, password } → { access_token, token_type, user } */
    login: (email, password) => request("POST", "/auth/login", { body: { email, password }, auth: false }),
    /** GET /auth/me → user */
    me: () => request("GET", "/auth/me"),
  },

  students: {
    getProfile: () => request("GET", "/students/profile"),
    updateProfile: (profile) => request("PUT", "/students/profile", { body: profile }),
    /** multipart/form-data, field name "file" */
    uploadCv: (file, onProgress) => {
      const formData = new FormData();
      formData.append("file", file);
      return request("POST", "/students/cv-upload", { formData, onProgress });
    },
    recommendations: (query) => request("GET", "/students/recommendations", { query }),
    applications: () => request("GET", "/students/applications"),
    savedScholarships: () => request("GET", "/students/saved-scholarships"),
    saveScholarship: (id) => request("POST", `/students/saved-scholarships/${encodeURIComponent(id)}`),
    unsaveScholarship: (id) => request("DELETE", `/students/saved-scholarships/${encodeURIComponent(id)}`),
  },

  scholarships: {
    /** GET /scholarships?q&country&degree(multi)&funding(multi)&major&page&page_size → { items, total, page, page_size } */
    list: (query) => request("GET", "/scholarships", { query }),
    get: (id) => request("GET", `/scholarships/${encodeURIComponent(id)}`),
    create: (payload) => request("POST", "/scholarships", { body: payload }),
    update: (id, payload) => request("PATCH", `/scholarships/${encodeURIComponent(id)}`, { body: payload }),
    remove: (id) => request("DELETE", `/scholarships/${encodeURIComponent(id)}`),
    applicants: (id, query) => request("GET", `/scholarships/${encodeURIComponent(id)}/applicants`, { query }),
  },

  applications: {
    /** POST /applications/apply  { scholarship_id, statement_of_purpose } */
    apply: (scholarshipId, statementOfPurpose) =>
      request("POST", "/applications/apply", {
        body: { scholarship_id: scholarshipId, statement_of_purpose: statementOfPurpose },
      }),
    /** PATCH /applications/{id}/status  { status } */
    setStatus: (applicationId, status) =>
      request("PATCH", `/applications/${encodeURIComponent(applicationId)}/status`, { body: { status } }),
  },

  providers: {
    myScholarships: () => request("GET", "/providers/me/scholarships"),
    myStats: () => request("GET", "/providers/me/stats"),
  },

  admin: {
    stats: () => request("GET", "/admin/stats"),
    providers: (query) => request("GET", "/admin/providers", { query }),
    verifyProvider: (id, isVerified) =>
      request("PATCH", `/admin/providers/${encodeURIComponent(id)}/verify`, { body: { is_verified: isVerified } }),
    scholarships: (query) => request("GET", "/admin/scholarships", { query }),
    reviewScholarship: (id, reviewStatus) =>
      request("PATCH", `/admin/scholarships/${encodeURIComponent(id)}/review`, { body: { review_status: reviewStatus } }),
  },
};
