/**
 * MOCK BACKEND — used only when CONFIG.USE_MOCK = true.
 *
 * It imitates the FastAPI backend described in docs/frontend/API_CONTRACT.md:
 *  - same paths, methods, status codes, JSON shapes and error format ({detail, code})
 *  - JWT-like tokens (unsigned) carrying { sub, role, name, exp }
 *  - role checks (403) and ownership checks, like the real Dependencies should do
 *  - a simplified version of the AI match formula from the project document:
 *      GPA (30 pts) + semantic similarity (70 pts)  →  0..100
 *
 * Data lives in localStorage (key CONFIG.STORAGE_KEYS.mockDb) so actions survive page reloads.
 * Reset it from the browser console:  localStorage.removeItem("ssp.mockDb")
 */
import { CONFIG, ROLES, APPLICATION_STATUS, REVIEW_STATUS } from "../config.js";
import { decodeJwt } from "../auth.js";
import { createSeed, SEED_VERSION } from "./seed.js";

/* ---------------- storage ---------------- */

function loadDb() {
  try {
    const stored = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.mockDb) || "null");
    if (stored && stored.__version === SEED_VERSION) return stored;
  } catch {
    /* corrupted → reseed */
  }
  const fresh = { __version: SEED_VERSION, ...createSeed() };
  saveDb(fresh);
  return fresh;
}

function saveDb(db) {
  try {
    localStorage.setItem(CONFIG.STORAGE_KEYS.mockDb, JSON.stringify(db));
  } catch {
    /* storage full / blocked — mock keeps working in memory */
  }
}

/* ---------------- helpers ---------------- */

class HttpError extends Error {
  constructor(status, code, detail) {
    super(detail);
    this.status = status;
    this.code = code;
    this.detail = detail;
  }
}

const ok = (body, status = 200) => ({ status, body });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const round2 = (n) => Math.round(n * 100) / 100;
const nowIso = () => new Date().toISOString();

function base64url(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function makeToken(user) {
  const header = { alg: "none", typ: "JWT" };
  const payload = { sub: String(user.id), role: user.role, name: user.full_name, exp: Math.floor(Date.now() / 1000) + 8 * 3600 };
  return `${base64url(header)}.${base64url(payload)}.mock-signature`;
}

function publicUser(db, user) {
  const out = { id: user.id, full_name: user.full_name, email: user.email, role: user.role, created_at: user.created_at };
  if (user.role === ROLES.PROVIDER) {
    const provider = db.providers.find((p) => p.user_id === user.id);
    out.provider = provider ? { id: provider.id, organization_name: provider.organization_name, is_verified: provider.is_verified } : null;
  }
  return out;
}

/** Equivalent of the backend "get_current_user" dependency + role check. */
function authUser(db, token, roles) {
  const claims = token ? decodeJwt(token) : null;
  if (!claims || (claims.exp && claims.exp * 1000 < Date.now())) {
    throw new HttpError(401, "UNAUTHORIZED", "Not authenticated");
  }
  const user = db.users.find((u) => String(u.id) === String(claims.sub));
  if (!user) throw new HttpError(401, "UNAUTHORIZED", "User not found");
  if (roles && !roles.includes(user.role)) throw new HttpError(403, "FORBIDDEN", "Not enough permissions");
  return user;
}

function optionalUser(db, token) {
  try {
    return token ? authUser(db, token) : null;
  } catch {
    return null;
  }
}

function providerOf(db, user) {
  return db.providers.find((p) => p.user_id === user.id);
}

function profileOf(db, userId) {
  return db.studentProfiles.find((p) => p.user_id === userId);
}

/** Profile completion: degree/major/gpa 60%, english 10%, skills 10%, CV 20%. */
function completion(profile) {
  if (!profile) return 0;
  let pct = 0;
  if (profile.degree_level) pct += 20;
  if (profile.major) pct += 20;
  if (profile.gpa !== null && profile.gpa !== undefined && profile.gpa !== "") pct += 20;
  if (profile.english_score) pct += 10;
  if (profile.skills?.length) pct += 10;
  if (profile.cv_file_name) pct += 20;
  return pct;
}

const isProfileReady = (profile) => Boolean(profile && profile.gpa !== null && profile.gpa !== undefined && profile.degree_level && profile.cv_file_name);

/**
 * Demo-only version of the match formula described in the API contract.
 * GPA part (30): 30 if gpa >= min, else (gpa / min) * 20.
 * Similarity part (70): faked with keyword overlap between the CV/skills and the scholarship.
 */
function computeMatch(profile, scholarship) {
  const reasons = [];
  const weaknesses = [];

  if (!isProfileReady(profile)) {
    return {
      match_score: null, gpa_score: 0, similarity_score: 0, is_eligible: false,
      reasons: [], weaknesses: [{ code: "PROFILE_INCOMPLETE", params: {} }],
    };
  }

  let gpaScore;
  if (profile.gpa >= scholarship.min_gpa) {
    gpaScore = 30;
    reasons.push({ code: "GPA_OK", params: { gpa: profile.gpa, min: scholarship.min_gpa } });
  } else {
    gpaScore = (profile.gpa / scholarship.min_gpa) * 20;
    weaknesses.push({ code: "GPA_BELOW_MIN", params: { gpa: profile.gpa, min: scholarship.min_gpa } });
  }

  const degreeOk = profile.degree_level === scholarship.target_degree;
  if (degreeOk) reasons.push({ code: "DEGREE_OK", params: { degree: scholarship.target_degree } });
  else weaknesses.push({ code: "DEGREE_MISMATCH", params: { degree: scholarship.target_degree } });

  if (scholarship.required_major !== "Any" && profile.major === scholarship.required_major) {
    reasons.push({ code: "MAJOR_OK", params: { major: scholarship.required_major } });
  }

  const haystack = `${(profile.skills || []).join(" ")} ${profile.extracted_cv_text || ""}`.toLowerCase();
  const keywords = scholarship.keywords || [];
  const matched = keywords.filter((k) => haystack.includes(k.toLowerCase()));
  const missing = keywords.filter((k) => !matched.includes(k));
  const similarity = keywords.length ? 0.35 + 0.6 * (matched.length / keywords.length) : 0.5;

  if (matched.length) reasons.push({ code: "SKILLS_MATCHED", params: { skills: matched.join(", ") } });
  if (missing.length) weaknesses.push({ code: "SKILLS_MISSING", params: { skills: missing.slice(0, 4).join(", ") } });

  const similarityScore = round2(similarity * 70);
  return {
    match_score: Math.min(100, round2(gpaScore + similarityScore)),
    gpa_score: round2(gpaScore),
    similarity_score: similarityScore,
    is_eligible: degreeOk && profile.gpa >= scholarship.min_gpa,
    reasons,
    weaknesses,
  };
}

function serializeScholarship(db, s, viewer) {
  const provider = db.providers.find((p) => p.id === s.provider_id);
  const { keywords, ...rest } = s; // keywords are mock-only
  const out = {
    ...rest,
    provider_name: provider?.organization_name || "",
    provider_verified: Boolean(provider?.is_verified),
    applicants_count: db.applications.filter((a) => a.scholarship_id === s.id).length,
  };
  if (viewer?.role === ROLES.STUDENT) {
    const application = db.applications.find((a) => a.scholarship_id === s.id && a.student_user_id === viewer.id);
    out.match = computeMatch(profileOf(db, viewer.id), s);
    out.is_saved = (db.saved[viewer.id] || []).includes(s.id);
    out.application = application ? { id: application.id, status: application.status, applied_at: application.applied_at } : null;
  }
  return out;
}

const isPublic = (s) => s.is_active && s.review_status === REVIEW_STATUS.APPROVED;

function paginate(items, query) {
  const page = Math.max(1, Number(query.get("page")) || 1);
  const pageSize = Math.min(50, Math.max(1, Number(query.get("page_size")) || CONFIG.PAGE_SIZE));
  const start = (page - 1) * pageSize;
  return { items: items.slice(start, start + pageSize), total: items.length, page, page_size: pageSize };
}

function validationError(field, msg) {
  return new HttpError(422, "VALIDATION_ERROR", [{ loc: ["body", field], msg, type: "value_error" }]);
}

function requireFields(body, fields) {
  for (const f of fields) {
    if (body?.[f] === undefined || body?.[f] === null || String(body[f]).trim() === "") {
      throw validationError(f, "Field required");
    }
  }
}

function ownScholarship(db, user, scholarshipId) {
  const scholarship = db.scholarships.find((s) => s.id === Number(scholarshipId));
  if (!scholarship) throw new HttpError(404, "NOT_FOUND", "Scholarship not found");
  const provider = providerOf(db, user);
  if (!provider || scholarship.provider_id !== provider.id) {
    throw new HttpError(403, "FORBIDDEN", "You do not own this scholarship");
  }
  return scholarship;
}

/* ---------------- routes ---------------- */

const routes = [];
const route = (method, pattern, handler) => {
  const keys = [];
  const regex = new RegExp(`^${pattern.replace(/\{(\w+)\}/g, (_, k) => (keys.push(k), "([^/]+)"))}$`);
  routes.push({ method, regex, keys, handler });
};

/* ----- auth ----- */
route("POST", "/auth/register", ({ db, body }) => {
  requireFields(body, ["full_name", "email", "password", "role"]);
  if (![ROLES.STUDENT, ROLES.PROVIDER].includes(body.role)) {
    throw new HttpError(403, "FORBIDDEN", "Role not allowed");
  }
  const email = String(body.email).trim().toLowerCase();
  if (db.users.some((u) => u.email.toLowerCase() === email)) {
    throw new HttpError(409, "EMAIL_EXISTS", "Email already registered");
  }
  const pw = String(body.password);
  if (!(pw.length >= 8 && /[A-Z]/.test(pw) && /[a-z]/.test(pw) && /\d/.test(pw))) {
    throw new HttpError(422, "WEAK_PASSWORD", "Password is too weak");
  }
  if (body.role === ROLES.PROVIDER) requireFields(body, ["organization_name", "country"]);

  const user = { id: ++db.sequences.user, full_name: body.full_name.trim(), email, password: pw, role: body.role, created_at: nowIso() };
  db.users.push(user);
  if (user.role === ROLES.STUDENT) {
    db.studentProfiles.push({ user_id: user.id, degree_level: null, major: null, gpa: null, english_score: null, skills: [], extracted_cv_text: "", cv_file_name: null, cv_file_size: null, cv_uploaded_at: null });
  } else {
    db.providers.push({ id: ++db.sequences.provider, user_id: user.id, organization_name: body.organization_name.trim(), country: body.country, official_website: body.official_website || "", is_verified: false });
  }
  return ok(publicUser(db, user), 201);
});

route("POST", "/auth/login", ({ db, body }) => {
  requireFields(body, ["email", "password"]);
  const user = db.users.find((u) => u.email.toLowerCase() === String(body.email).trim().toLowerCase());
  if (!user || user.password !== body.password) {
    throw new HttpError(401, "INVALID_CREDENTIALS", "Incorrect email or password");
  }
  return ok({ access_token: makeToken(user), token_type: "bearer", user: publicUser(db, user) });
});

route("GET", "/auth/me", ({ db, token }) => ok(publicUser(db, authUser(db, token))));

/* ----- students ----- */
route("GET", "/students/profile", ({ db, token }) => {
  const user = authUser(db, token, [ROLES.STUDENT]);
  const profile = profileOf(db, user.id);
  return ok({ ...profile, completion: completion(profile) });
});

route("PUT", "/students/profile", ({ db, token, body }) => {
  const user = authUser(db, token, [ROLES.STUDENT]);
  requireFields(body, ["degree_level", "major", "gpa"]);
  const gpa = Number(body.gpa);
  if (!(gpa >= 0 && gpa <= CONFIG.GPA_MAX)) throw validationError("gpa", `GPA must be between 0 and ${CONFIG.GPA_MAX}`);
  const profile = profileOf(db, user.id);
  Object.assign(profile, {
    degree_level: body.degree_level,
    major: body.major,
    gpa,
    english_score: body.english_score === "" || body.english_score == null ? null : Number(body.english_score),
    skills: Array.isArray(body.skills) ? body.skills.slice(0, 30) : profile.skills,
  });
  return ok({ ...profile, completion: completion(profile) });
});

route("POST", "/students/cv-upload", async ({ db, token, formData, onProgress }) => {
  const user = authUser(db, token, [ROLES.STUDENT]);
  const file = formData?.get("file");
  if (!file) throw validationError("file", "Field required");
  if (!(file.type === "application/pdf" || /\.pdf$/i.test(file.name))) {
    throw new HttpError(415, "INVALID_FILE_TYPE", "Only PDF files are allowed");
  }
  if (file.size > CONFIG.CV_MAX_SIZE_MB * 1024 * 1024) {
    throw new HttpError(413, "FILE_TOO_LARGE", `Max size is ${CONFIG.CV_MAX_SIZE_MB}MB`);
  }
  for (const pct of [20, 45, 70, 100]) {
    onProgress?.(pct);
    await sleep(120);
  }
  const profile = profileOf(db, user.id);
  const skills = profile.skills?.length ? profile.skills : ["Python", "SQL", "Data Analysis", "Machine Learning"];
  Object.assign(profile, {
    cv_file_name: file.name,
    cv_file_size: file.size,
    cv_uploaded_at: nowIso(),
    skills,
    extracted_cv_text: `${user.full_name} — (mock extraction from ${file.name}). Skills: ${skills.join(", ")}. Major: ${profile.major || "-"}. GPA: ${profile.gpa ?? "-"}.`,
  });
  return ok({
    cv_file_name: profile.cv_file_name,
    cv_file_size: profile.cv_file_size,
    cv_uploaded_at: profile.cv_uploaded_at,
    extracted_cv_text: profile.extracted_cv_text,
    skills: profile.skills,
    completion: completion(profile),
  });
});

route("GET", "/students/recommendations", ({ db, token, query }) => {
  const user = authUser(db, token, [ROLES.STUDENT]);
  const items = db.scholarships
    .filter(isPublic)
    .map((s) => serializeScholarship(db, s, user))
    .filter((s) => s.match.is_eligible) // "hard filter" from the project document
    .sort((a, b) => b.match.match_score - a.match.match_score);
  return ok(paginate(items, query));
});

route("GET", "/students/applications", ({ db, token }) => {
  const user = authUser(db, token, [ROLES.STUDENT]);
  const items = db.applications
    .filter((a) => a.student_user_id === user.id)
    .sort((a, b) => b.applied_at.localeCompare(a.applied_at))
    .map((a) => {
      const s = db.scholarships.find((x) => x.id === a.scholarship_id);
      const provider = db.providers.find((p) => p.id === s?.provider_id);
      return {
        id: a.id, scholarship_id: a.scholarship_id, scholarship_title: s?.title || "",
        provider_name: provider?.organization_name || "", country: s?.country || "",
        ai_match_score: a.ai_match_score, status: a.status, applied_at: a.applied_at, deadline: s?.deadline,
      };
    });
  return ok({ items, total: items.length });
});

route("GET", "/students/saved-scholarships", ({ db, token }) => {
  const user = authUser(db, token, [ROLES.STUDENT]);
  const ids = db.saved[user.id] || [];
  const items = db.scholarships.filter((s) => ids.includes(s.id)).map((s) => serializeScholarship(db, s, user));
  return ok({ items, total: items.length });
});

route("POST", "/students/saved-scholarships/{id}", ({ db, token, params }) => {
  const user = authUser(db, token, [ROLES.STUDENT]);
  const id = Number(params.id);
  if (!db.scholarships.some((s) => s.id === id)) throw new HttpError(404, "NOT_FOUND", "Scholarship not found");
  db.saved[user.id] = Array.from(new Set([...(db.saved[user.id] || []), id]));
  return ok({ scholarship_id: id, is_saved: true }, 201);
});

route("DELETE", "/students/saved-scholarships/{id}", ({ db, token, params }) => {
  const user = authUser(db, token, [ROLES.STUDENT]);
  db.saved[user.id] = (db.saved[user.id] || []).filter((x) => x !== Number(params.id));
  return ok(null, 204);
});

/* ----- scholarships ----- */
route("GET", "/scholarships", ({ db, token, query }) => {
  const viewer = optionalUser(db, token);
  const q = (query.get("q") || "").trim().toLowerCase();
  const country = query.get("country");
  const degrees = query.getAll("degree");
  const funding = query.getAll("funding");
  const major = query.get("major");
  const sort = query.get("sort") || "newest";

  let items = db.scholarships.filter(isPublic).filter((s) => {
    const provider = db.providers.find((p) => p.id === s.provider_id);
    if (q && !`${s.title} ${s.description} ${provider?.organization_name}`.toLowerCase().includes(q)) return false;
    if (country && s.country !== country) return false;
    if (degrees.length && !degrees.includes(s.target_degree)) return false;
    if (funding.length && !funding.includes(s.funding_type)) return false;
    if (major && s.required_major !== major && s.required_major !== "Any") return false;
    return true;
  });

  items = items.map((s) => serializeScholarship(db, s, viewer));
  if (sort === "match" && viewer?.role === ROLES.STUDENT) {
    items.sort((a, b) => (b.match?.match_score ?? -1) - (a.match?.match_score ?? -1));
  } else if (sort === "deadline") {
    items.sort((a, b) => a.deadline.localeCompare(b.deadline));
  } else {
    items.sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  return ok(paginate(items, query));
});

route("GET", "/scholarships/{id}", ({ db, token, params }) => {
  const viewer = optionalUser(db, token);
  const s = db.scholarships.find((x) => x.id === Number(params.id));
  const provider = s && db.providers.find((p) => p.id === s.provider_id);
  const canSeeHidden = viewer && (viewer.role === ROLES.ADMIN || (provider && provider.user_id === viewer.id));
  if (!s || (!isPublic(s) && !canSeeHidden)) throw new HttpError(404, "NOT_FOUND", "Scholarship not found");
  return ok(serializeScholarship(db, s, viewer));
});

function readScholarshipBody(body, partial = false) {
  if (!partial) {
    requireFields(body, ["title", "country", "target_degree", "required_major", "min_gpa", "funding_type", "requirements_text", "deadline"]);
  }
  const out = {};
  ["title", "country", "target_degree", "required_major", "funding_type", "description", "requirements_text", "deadline"].forEach((k) => {
    if (body[k] !== undefined) out[k] = typeof body[k] === "string" ? body[k].trim() : body[k];
  });
  if (body.min_gpa !== undefined) {
    const gpa = Number(body.min_gpa);
    if (!(gpa >= 0 && gpa <= CONFIG.GPA_MAX)) throw validationError("min_gpa", "Invalid GPA");
    out.min_gpa = gpa;
  }
  if (body.funding_percentage !== undefined) out.funding_percentage = body.funding_percentage === null ? null : Number(body.funding_percentage);
  if (body.is_active !== undefined) out.is_active = Boolean(body.is_active);
  return out;
}

route("POST", "/scholarships", ({ db, token, body }) => {
  const user = authUser(db, token, [ROLES.PROVIDER]);
  const provider = providerOf(db, user);
  if (!provider?.is_verified) throw new HttpError(403, "PROVIDER_NOT_VERIFIED", "Provider is not verified yet");
  const data = readScholarshipBody(body);
  const s = {
    id: ++db.sequences.scholarship, provider_id: provider.id, description: "", funding_percentage: data.funding_type === "Full" ? 100 : null,
    ...data, is_active: true, review_status: REVIEW_STATUS.PENDING, created_at: nowIso(),
    keywords: String(`${data.requirements_text} ${data.description || ""}`).toLowerCase().match(/[a-z][a-z ]{2,}/g)?.slice(0, 6) || [],
  };
  db.scholarships.push(s);
  return ok(serializeScholarship(db, s, user), 201);
});

route("PATCH", "/scholarships/{id}", ({ db, token, params, body }) => {
  const user = authUser(db, token, [ROLES.PROVIDER]);
  const s = ownScholarship(db, user, params.id);
  Object.assign(s, readScholarshipBody(body, true));
  return ok(serializeScholarship(db, s, user));
});

route("DELETE", "/scholarships/{id}", ({ db, token, params }) => {
  const user = authUser(db, token, [ROLES.PROVIDER]);
  const s = ownScholarship(db, user, params.id);
  // Soft delete (keeps applications history) — recommended for the backend too.
  s.is_active = false;
  s.deleted = true;
  return ok(null, 204);
});

route("GET", "/scholarships/{id}/applicants", ({ db, token, params, query }) => {
  const user = authUser(db, token, [ROLES.PROVIDER, ROLES.ADMIN]);
  const s = user.role === ROLES.ADMIN ? db.scholarships.find((x) => x.id === Number(params.id)) : ownScholarship(db, user, params.id);
  if (!s) throw new HttpError(404, "NOT_FOUND", "Scholarship not found");
  const status = query.get("status");
  const all = db.applications.filter((a) => a.scholarship_id === s.id);
  const counts = Object.values(APPLICATION_STATUS).reduce((acc, st) => ({ ...acc, [st]: all.filter((a) => a.status === st).length }), {});
  const items = all
    .filter((a) => !status || a.status === status)
    .sort((a, b) => b.ai_match_score - a.ai_match_score) // ranked by AI score (desc)
    .map((a) => {
      const student = db.users.find((u) => u.id === a.student_user_id);
      const profile = profileOf(db, a.student_user_id) || {};
      return {
        application_id: a.id, student_user_id: a.student_user_id, full_name: student?.full_name || "",
        email: student?.email || "", gpa: profile.gpa, major: profile.major, english_score: profile.english_score,
        ai_match_score: a.ai_match_score, status: a.status, applied_at: a.applied_at,
        statement_of_purpose: a.statement_of_purpose,
      };
    });
  return ok({ scholarship: { id: s.id, title: s.title, deadline: s.deadline }, counts, items, total: items.length });
});

/* ----- applications ----- */
route("POST", "/applications/apply", ({ db, token, body }) => {
  const user = authUser(db, token, [ROLES.STUDENT]);
  requireFields(body, ["scholarship_id", "statement_of_purpose"]);
  if (String(body.statement_of_purpose).trim().length < 50) {
    throw validationError("statement_of_purpose", "Statement of purpose must be at least 50 characters");
  }
  const s = db.scholarships.find((x) => x.id === Number(body.scholarship_id));
  if (!s || !isPublic(s)) throw new HttpError(404, "NOT_FOUND", "Scholarship not found");
  if (new Date(s.deadline).getTime() < Date.now()) throw new HttpError(400, "DEADLINE_PASSED", "Deadline has passed");
  const profile = profileOf(db, user.id);
  if (!isProfileReady(profile)) throw new HttpError(400, "PROFILE_INCOMPLETE", "Complete your academic profile and upload your CV first");
  if (db.applications.some((a) => a.scholarship_id === s.id && a.student_user_id === user.id)) {
    throw new HttpError(409, "ALREADY_APPLIED", "You already applied to this scholarship");
  }
  const match = computeMatch(profile, s);
  const application = {
    id: ++db.sequences.application, scholarship_id: s.id, student_user_id: user.id,
    ai_match_score: match.match_score, statement_of_purpose: String(body.statement_of_purpose).trim(),
    status: APPLICATION_STATUS.PENDING, applied_at: nowIso(),
  };
  db.applications.push(application);
  return ok(application, 201);
});

route("PATCH", "/applications/{id}/status", ({ db, token, params, body }) => {
  const user = authUser(db, token, [ROLES.PROVIDER]);
  const application = db.applications.find((a) => a.id === Number(params.id));
  if (!application) throw new HttpError(404, "NOT_FOUND", "Application not found");
  ownScholarship(db, user, application.scholarship_id);
  if (!Object.values(APPLICATION_STATUS).includes(body?.status)) throw validationError("status", "Invalid status");
  application.status = body.status;
  return ok(application);
});

/* ----- providers ----- */
route("GET", "/providers/me/scholarships", ({ db, token }) => {
  const user = authUser(db, token, [ROLES.PROVIDER]);
  const provider = providerOf(db, user);
  const items = db.scholarships
    .filter((s) => s.provider_id === provider.id && !s.deleted)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((s) => serializeScholarship(db, s, user));
  return ok({ items, total: items.length });
});

route("GET", "/providers/me/stats", ({ db, token }) => {
  const user = authUser(db, token, [ROLES.PROVIDER]);
  const provider = providerOf(db, user);
  const ids = db.scholarships.filter((s) => s.provider_id === provider.id && !s.deleted).map((s) => s.id);
  const apps = db.applications.filter((a) => ids.includes(a.scholarship_id));
  return ok({
    scholarships_count: ids.length,
    applicants_count: apps.length,
    shortlisted_count: apps.filter((a) => a.status === APPLICATION_STATUS.SHORTLISTED).length,
    accepted_count: apps.filter((a) => a.status === APPLICATION_STATUS.ACCEPTED).length,
  });
});

/* ----- admin ----- */
route("GET", "/public/stats", ({ db }) => {
  const scholarships = db.scholarships.filter((scholarship) => !scholarship.deleted && isPublic(scholarship));
  return ok({
    scholarships_count: scholarships.length,
    providers_count: db.providers.filter((provider) => provider.is_verified).length,
    countries_count: new Set(scholarships.map((scholarship) => scholarship.country)).size,
  });
});

route("GET", "/admin/stats", ({ db, token }) => {
  authUser(db, token, [ROLES.ADMIN]);
  const scores = db.applications.map((a) => a.ai_match_score);
  const monthly = db.monthlyApplicationsHistory.map((m) => ({
    month: m.month,
    count: m.count + db.applications.filter((a) => a.applied_at.startsWith(m.month)).length,
  }));
  return ok({
    students_count: db.users.filter((u) => u.role === ROLES.STUDENT).length,
    providers_count: db.providers.length,
    verified_providers_count: db.providers.filter((p) => p.is_verified).length,
    pending_providers_count: db.providers.filter((p) => !p.is_verified).length,
    scholarships_count: db.scholarships.filter(isPublic).length,
    pending_scholarships_count: db.scholarships.filter((s) => s.review_status === REVIEW_STATUS.PENDING && !s.deleted).length,
    applications_count: db.applications.length,
    monthly_applications: monthly,
    match_distribution: {
      high: scores.filter((s) => s >= CONFIG.MATCH_THRESHOLDS.high).length,
      medium: scores.filter((s) => s >= CONFIG.MATCH_THRESHOLDS.medium && s < CONFIG.MATCH_THRESHOLDS.high).length,
      low: scores.filter((s) => s < CONFIG.MATCH_THRESHOLDS.medium).length,
    },
  });
});

route("GET", "/admin/providers", ({ db, token, query }) => {
  authUser(db, token, [ROLES.ADMIN]);
  const verified = query.get("verified");
  const items = db.providers
    .filter((p) => verified === null || String(p.is_verified) === verified)
    .map((p) => {
      const u = db.users.find((x) => x.id === p.user_id);
      return { ...p, email: u?.email || "", created_at: u?.created_at, scholarships_count: db.scholarships.filter((s) => s.provider_id === p.id).length };
    });
  return ok({ items, total: items.length });
});

route("PATCH", "/admin/providers/{id}/verify", ({ db, token, params, body }) => {
  authUser(db, token, [ROLES.ADMIN]);
  const provider = db.providers.find((p) => p.id === Number(params.id));
  if (!provider) throw new HttpError(404, "NOT_FOUND", "Provider not found");
  provider.is_verified = body?.is_verified !== false;
  return ok(provider);
});

route("GET", "/admin/scholarships", ({ db, token, query }) => {
  const admin = authUser(db, token, [ROLES.ADMIN]);
  const review = query.get("review");
  const items = db.scholarships
    .filter((s) => !s.deleted && (!review || s.review_status === review))
    .map((s) => serializeScholarship(db, s, admin));
  return ok({ items, total: items.length });
});

route("PATCH", "/admin/scholarships/{id}/review", ({ db, token, params, body }) => {
  authUser(db, token, [ROLES.ADMIN]);
  const s = db.scholarships.find((x) => x.id === Number(params.id));
  if (!s) throw new HttpError(404, "NOT_FOUND", "Scholarship not found");
  if (![REVIEW_STATUS.APPROVED, REVIEW_STATUS.REJECTED].includes(body?.review_status)) {
    throw validationError("review_status", "Invalid review status");
  }
  s.review_status = body.review_status;
  return ok(serializeScholarship(db, s, null));
});

/* ---------------- entry point used by api.js ---------------- */

export async function handleMockRequest({ method, url, body, formData, token, onProgress }) {
  await sleep(CONFIG.MOCK_DELAY_MS);
  const parsed = new URL(url, "http://mock.local");
  const db = loadDb();

  for (const r of routes) {
    if (r.method !== method) continue;
    const m = parsed.pathname.match(r.regex);
    if (!m) continue;
    const params = Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])]));
    try {
      const result = await r.handler({ db, body, formData, token, params, query: parsed.searchParams, onProgress });
      if (method !== "GET") saveDb(db);
      return result;
    } catch (err) {
      if (err instanceof HttpError) return { status: err.status, body: { detail: err.detail, code: err.code } };
      console.error("[mock] handler crashed", err);
      return { status: 500, body: { detail: String(err?.message || err), code: "SERVER_ERROR" } };
    }
  }
  return { status: 404, body: { detail: `Mock route not found: ${method} ${parsed.pathname}`, code: "NOT_FOUND" } };
}
