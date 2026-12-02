/**
 * Session & role guards.
 *
 * - The JWT returned by POST /auth/login is stored in localStorage (decision from the
 *   project document) and sent by api.js as "Authorization: Bearer <token>".
 * - We DECODE the token payload only to read `role` / `exp` for the UI.
 *   We never "verify" it here — real authorization is the backend's job.
 */
import { CONFIG, HOME_BY_ROLE } from "./config.js";

const { token: TOKEN_KEY, user: USER_KEY } = CONFIG.STORAGE_KEYS;

function readStorage(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function getToken() {
  return readStorage(TOKEN_KEY);
}

/** Decodes the (base64url) payload of a JWT. Returns null if malformed. */
export function decodeJwt(token) {
  try {
    const payload = token.split(".")[1];
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(payload.length / 4) * 4, "=");
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}

export function isTokenExpired(token) {
  const payload = decodeJwt(token);
  if (!payload) return true;
  if (!payload.exp) return false;
  return payload.exp * 1000 <= Date.now();
}

/** Saves the login response: { access_token, user }. */
export function setSession({ access_token: accessToken, user }) {
  localStorage.setItem(TOKEN_KEY, accessToken);
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
}

/** Updates the cached user (e.g. after GET /auth/me). */
export function setCachedUser(user) {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {
    /* ignore */
  }
}

/** Current user (from cache) or null. Also clears an expired session. */
export function getCurrentUser() {
  const token = getToken();
  if (!token || isTokenExpired(token)) {
    if (token) clearSession();
    return null;
  }
  try {
    const cached = JSON.parse(readStorage(USER_KEY) || "null");
    if (cached) return cached;
  } catch {
    /* fall through */
  }
  // Fallback: build a minimal user from the token claims.
  const claims = decodeJwt(token);
  return claims ? { id: Number(claims.sub) || claims.sub, role: claims.role, full_name: claims.name || "" } : null;
}

export const isLoggedIn = () => Boolean(getCurrentUser());

export function homeFor(role) {
  return HOME_BY_ROLE[role] || "index.html";
}

/** Sends the user to the login page and remembers where to come back. */
export function redirectToLogin() {
  const here = window.location.pathname.split("/").pop() + window.location.search;
  window.location.href = `auth.html?next=${encodeURIComponent(here || "index.html")}`;
}

/**
 * Page guard. Call at the top of protected pages:
 *   const user = requireRole(["Student"]);
 * - not logged in → auth.html?next=…
 * - wrong role    → that role's own dashboard
 */
export function requireRole(roles) {
  const user = getCurrentUser();
  if (!user) {
    redirectToLogin();
    return null;
  }
  if (roles?.length && !roles.includes(user.role)) {
    window.location.replace(homeFor(user.role));
    return null;
  }
  return user;
}

export function logout() {
  clearSession();
  window.location.href = "index.html";
}
