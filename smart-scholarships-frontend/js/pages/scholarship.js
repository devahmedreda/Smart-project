/**
 * scholarship.html?id=… — details, AI match breakdown, and the application form.
 * Who sees what:
 *   guest    → details + "login to apply"
 *   student  → + match ring, reasons/weaknesses, save button, application form (or its status)
 *   provider/admin → details only
 */
import { initPage } from "../app.js";
import { api } from "../api.js";
import { t } from "../i18n.js";
import { $, html, render, getParam, setLoading, setFieldError, clearFormErrors } from "../utils/dom.js";
import { ROLES } from "../config.js";
import { formatDate, daysUntil } from "../utils/format.js";
import * as v from "../utils/validators.js";
import {
  pill, fundingPill, matchRing, reasonText, statusBadge, scholarshipCard, emptyState, errorState,
  loadingBlock, toast, errorMessage, degreeLabel, countryLabel, majorLabel, fundingLabel,
} from "../components/ui.js";

const ctx = initPage({ page: "scholarships", titleKey: "scholarship.title" });
const main = $("#main");
const id = getParam("id");
const MIN_STATEMENT = 50;
const MAX_STATEMENT = 2000;

if (ctx) {
  if (!id) render(main, emptyState(t("errors.NOT_FOUND"), "", html`<a class="btn btn--primary" href="scholarships.html">${t("scholarship.backToList")}</a>`));
  else load();
}

async function load() {
  render(main, loadingBlock());
  try {
    const s = await api.scholarships.get(id);
    document.title = `${s.title} — ${t("app.name")}`;
    draw(s);
    loadSimilar(s);
  } catch (error) {
    if (error.status === 404) {
      render(main, emptyState(t("errors.NOT_FOUND"), "", html`<a class="btn btn--primary" href="scholarships.html">${t("scholarship.backToList")}</a>`));
    } else {
      render(main, errorState(error, "retry"));
      $("#retry")?.addEventListener("click", load);
    }
  }
}

function draw(s) {
  const user = ctx.user;
  const isStudent = user?.role === ROLES.STUDENT;
  const left = daysUntil(s.deadline);
  const closed = !s.is_active || (left !== null && left < 0);

  render(
    main,
    html`
      <a class="back-link" href="scholarships.html">← ${t("scholarship.backToList")}</a>
      <header class="details-head">
        <h1>${s.title}</h1>
        <div class="pill-row">
          ${pill(degreeLabel(s.target_degree))}
          ${fundingPill(s)}
          ${s.provider_verified ? pill(`✓ ${t("scholarship.verified")}`, "primary") : ""}
          ${closed ? pill(t("scholarship.closed"), "danger") : ""}
        </div>
        <p class="text-muted mt-2 mb-0">
          ${s.provider_name} • ${countryLabel(s.country)} •
          ${t("scholarship.deadline")}: <span class="date">${formatDate(s.deadline)}</span>
          ${left !== null && left >= 0 && left <= 30 ? html` • <strong>${t("scholarship.daysLeft", { n: left })}</strong>` : ""}
        </p>
      </header>

      <div class="two-col">
        <div>
          <section class="card">
            <h2 class="card__title">${t("scholarship.about")}</h2>
            <p class="mb-0">${s.description || "—"}</p>
          </section>

          <section class="card">
            <h2 class="card__title">${t("scholarship.requirements")}</h2>
            <ul class="req-list">
              ${String(s.requirements_text || "").split("\n").filter(Boolean).map((line) => html`<li>${line}</li>`)}
            </ul>
            <div class="pill-row mt-4">
              ${pill(`${t("scholarship.minGpa")}: ${s.min_gpa}`)}
              ${s.required_major && s.required_major !== "Any" ? pill(majorLabel(s.required_major)) : ""}
            </div>
          </section>

          ${applicationSection(s, { isStudent, closed })}
        </div>

        <aside>${sideCard(s, { isStudent, closed })}</aside>
      </div>
      <section class="section" id="similar-section" hidden>
        <h2>${t("scholarship.similar")}</h2>
        <div class="grid grid-3" id="similar"></div>
      </section>`
  );

  bindActions(s);
}

/* ---------- side column: match + actions ---------- */
function sideCard(s, { isStudent, closed }) {
  if (!ctx.user) {
    return html`
      <div class="card text-center">
        <p>${t("scholarship.loginToSeeMatch")}</p>
        <a class="btn btn--primary btn--block" href="auth.html?next=${encodeURIComponent(`scholarship.html?id=${s.id}`)}">${t("nav.login")}</a>
      </div>`;
  }
  if (!isStudent) {
    return html`<div class="card"><p class="mb-0 text-muted">${t("scholarship.studentsOnly")}</p></div>`;
  }

  const m = s.match;
  const hasScore = m && m.match_score !== null;
  return html`
    <div class="card">
      ${hasScore
        ? html`
            ${matchRing(m.match_score)}
            <div class="match-breakdown">
              <div class="match-breakdown__row"><span>${t("match.gpaPart")}</span><strong class="ltr">${m.gpa_score} / 30</strong></div>
              <div class="match-breakdown__row"><span>${t("match.similarityPart")}</span><strong class="ltr">${m.similarity_score} / 70</strong></div>
            </div>
            ${m.reasons?.length ? html`<ul class="reason-list">${m.reasons.map((r) => html`<li>${reasonText(r)}</li>`)}</ul>` : ""}
            ${m.weaknesses?.length ? html`<ul class="reason-list reason-list--weak">${m.weaknesses.map((r) => html`<li>${reasonText(r)}</li>`)}</ul>` : ""}`
        : html`
            <div class="alert alert--warning">${t("match.profileIncomplete")}</div>
            <a class="btn btn--outline btn--block mt-4" href="student-profile.html">${t("match.completeProfile")}</a>`}
      <div class="grid mt-4" style="gap:var(--space-2)">
        ${s.application
          ? html`<div class="text-center">${t("scholarship.yourApplication")}: ${statusBadge(s.application.status)}</div>`
          : closed
            ? ""
            : html`<a class="btn btn--primary btn--block" href="#apply">${t("scholarship.applyNow")}</a>`}
        <button type="button" class="btn btn--ghost btn--block" id="save-btn" aria-pressed="${s.is_saved}">
          ${s.is_saved ? `★ ${t("scholarship.saved")}` : `☆ ${t("scholarship.save")}`}
        </button>
      </div>
    </div>`;
}

/* ---------- application form ---------- */
function applicationSection(s, { isStudent, closed }) {
  if (!isStudent) return "";
  if (s.application) {
    return html`<section class="card" id="apply"><div class="alert alert--success">${t("apply.alreadyApplied")} ${statusBadge(s.application.status)}</div></section>`;
  }
  if (closed) {
    return html`<section class="card" id="apply"><div class="alert alert--warning">${t("apply.closed")}</div></section>`;
  }
  const incomplete = !s.match || s.match.match_score === null;
  return html`
    <section class="card" id="apply">
      <h2 class="card__title">${t("apply.title")}</h2>
      <p class="card__subtitle">${t("apply.subtitle")}</p>
      ${incomplete
        ? html`<div class="alert alert--warning">${t("apply.needProfile")} <a href="student-profile.html">${t("match.completeProfile")}</a></div>`
        : html`
            <form class="form" id="apply-form" novalidate>
              <div class="field">
                <label class="field__label" for="sop">${t("apply.statement")} <span class="req">*</span></label>
                <textarea class="textarea" id="sop" name="statement" rows="7" maxlength="${MAX_STATEMENT}" required></textarea>
                <div class="field__hint"><span id="sop-count" class="ltr">0</span> / ${MAX_STATEMENT} — ${t("apply.statementHint", { n: MIN_STATEMENT })}</div>
                <div class="field__error" role="alert"></div>
              </div>
              <div class="alert alert--info">${t("apply.cvAttached")}</div>
              <div class="form-actions"><button class="btn btn--primary btn--lg" type="submit">${t("apply.submit")}</button></div>
            </form>`}
    </section>`;
}

function bindActions(s) {
  // Save / unsave (student only)
  $("#save-btn")?.addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    setLoading(btn, true);
    try {
      if (s.is_saved) await api.students.unsaveScholarship(s.id);
      else await api.students.saveScholarship(s.id);
      s.is_saved = !s.is_saved;
      toast(t(s.is_saved ? "toast.saved" : "toast.unsaved"), "success");
      draw(s);
    } catch (error) {
      toast(errorMessage(error), "error");
      setLoading(btn, false);
    }
  });

  // Apply
  const form = $("#apply-form");
  if (!form) return;
  const textarea = $("#sop");
  textarea.addEventListener("input", () => ($("#sop-count").textContent = String(textarea.value.length)));

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearFormErrors(form);
    const text = textarea.value.trim();
    const problem = v.minLength(text, MIN_STATEMENT);
    if (problem) {
      setFieldError(textarea, t("validation.minLength", { n: MIN_STATEMENT }));
      return;
    }
    const btn = form.querySelector('button[type="submit"]');
    setLoading(btn, true);
    try {
      const application = await api.applications.apply(s.id, text);
      toast(t("apply.success"), "success");
      s.application = { id: application.id, status: application.status, applied_at: application.applied_at };
      draw(s);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      setLoading(btn, false);
      if (error.code === "PROFILE_INCOMPLETE") toast(t("errors.PROFILE_INCOMPLETE"), "error");
      else if (error.fields?.statement_of_purpose) setFieldError(textarea, error.fields.statement_of_purpose);
      else toast(errorMessage(error), "error");
    }
  });
}

async function loadSimilar(s) {
  try {
    const { items } = await api.scholarships.list({ page: 1, page_size: 4, degree: [s.target_degree] });
    const others = items.filter((x) => String(x.id) !== String(s.id)).slice(0, 3);
    if (!others.length) return;
    $("#similar-section").hidden = false;
    render($("#similar"), others.map((x) => scholarshipCard(x)));
  } catch {
    /* similar scholarships are optional — ignore errors */
  }
}
