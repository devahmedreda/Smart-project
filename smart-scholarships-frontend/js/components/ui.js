/**
 * Small UI components shared by all pages. Each returns safe markup via html``,
 * so callers can nest them:  render(el, html`<div>${statusBadge(app.status)}</div>`)
 */
import { html, raw } from "../utils/dom.js";
import { t } from "../i18n.js";
import { formatDate, formatPercent, matchLevel, formatNumber } from "../utils/format.js";
import { APPLICATION_STATUS } from "../config.js";

/* ---------- labels for enums ---------- */
export const degreeLabel = (v) => (v ? t(`degree.${v}`) : "—");
export const fundingLabel = (type, pct) =>
  type === "Partial" && pct ? `${t("funding.Partial")} ${pct}%` : type ? t(`funding.${type}`) : "—";
export const countryLabel = (v) => (v ? t(`country.${v}`) : "—");
export const majorLabel = (v) => (v ? t(`major.${v}`) : "—");

const STATUS_STYLE = {
  [APPLICATION_STATUS.PENDING]: "warning",
  [APPLICATION_STATUS.SHORTLISTED]: "info",
  [APPLICATION_STATUS.ACCEPTED]: "success",
  [APPLICATION_STATUS.REJECTED]: "danger",
};

export function statusBadge(status) {
  return html`<span class="pill pill--${STATUS_STYLE[status] || "info"}">${t(`status.${status}`)}</span>`;
}

export function pill(text, variant = "") {
  return html`<span class="pill ${variant ? `pill--${variant}` : ""}">${text}</span>`;
}

export function fundingPill(s) {
  return pill(fundingLabel(s.funding_type, s.funding_percentage), s.funding_type === "Full" ? "success" : "warning");
}

/* ---------- match score ---------- */
export function matchBar(score) {
  if (score === null || score === undefined) return "";
  const level = matchLevel(score);
  const value = Math.max(0, Math.min(100, Number(score)));
  return html`
    <div class="match match--${level}" role="img" aria-label="${t("match.ariaLabel", { score: Math.round(value) })}">
      <span class="match__value">${formatPercent(value)}</span>
      <span class="match__track"><span class="match__fill" style="width:${value}%"></span></span>
    </div>`;
}

export function matchText(score) {
  if (score === null || score === undefined) return html`<span class="text-muted">—</span>`;
  return html`<span class="match-text match-text--${matchLevel(score)}">${formatPercent(score)}</span>`;
}

export function matchRing(score) {
  const value = Math.max(0, Math.min(100, Number(score) || 0));
  return html`
    <div class="ring ring--${matchLevel(value)}" style="--value:${value}" role="img" aria-label="${t("match.ariaLabel", { score: Math.round(value) })}">
      <div class="ring__content">
        <div class="ring__value">${formatPercent(value)}</div>
        <div class="ring__label">${t("match.label")}</div>
      </div>
    </div>`;
}

/** Translates a structured reason/weakness from the AI engine: { code, params }. */
export function reasonText(item) {
  const params = { ...item.params };
  if (params.degree) params.degree = degreeLabel(params.degree);
  if (params.major) params.major = majorLabel(params.major);
  return t(`reason.${item.code}`, params);
}

/* ---------- scholarship card ---------- */
export function scholarshipCard(s, { showMatch = true } = {}) {
  const score = s.match?.match_score;
  return html`
    <article class="s-card">
      <div class="s-card__top">
        <div class="pill-row">${fundingPill(s)}</div>
        ${pill(degreeLabel(s.target_degree))}
      </div>
      <div>
        <h3 class="s-card__title">${s.title}</h3>
        <div class="s-card__meta">${s.provider_name} • ${countryLabel(s.country)}</div>
      </div>
      ${showMatch && score !== undefined && score !== null ? matchBar(score) : ""}
      <div class="s-card__footer">
        <span class="s-card__deadline">${t("scholarship.deadline")}: <span class="date">${formatDate(s.deadline)}</span></span>
        <a class="btn btn--navy btn--sm" href="scholarship.html?id=${encodeURIComponent(s.id)}">${t("common.detailsAndApply")}</a>
      </div>
    </article>`;
}

/* ---------- stat card ---------- */
export function statCard(value, label, variant = "") {
  return html`
    <div class="stat ${variant ? `stat--${variant}` : ""}">
      <div class="stat__value">${typeof value === "number" ? formatNumber(value) : value}</div>
      <div class="stat__label">${label}</div>
    </div>`;
}

/* ---------- states ---------- */
export function loadingCards(count = 3) {
  return raw(Array.from({ length: count }, () => '<div class="skeleton" aria-hidden="true"></div>').join(""));
}

export function loadingBlock() {
  return html`<div class="skeleton" role="status" aria-label="${t("common.loading")}"></div>`;
}

export function emptyState(title, text = "", action = "") {
  return html`
    <div class="state">
      <div class="state__title">${title}</div>
      ${text ? html`<p class="mb-0">${text}</p>` : ""}
      ${action ? html`<div class="mt-4">${action}</div>` : ""}
    </div>`;
}

export function errorState(error, retryId = "") {
  return html`
    <div class="state state--error" role="alert">
      <div class="state__title">${t("errors.loadFailed")}</div>
      <p class="mb-0">${errorMessage(error)}</p>
      ${retryId ? html`<button class="btn btn--outline btn--sm mt-4" id="${retryId}">${t("common.retry")}</button>` : ""}
    </div>`;
}

/** Turns an ApiError into a user-friendly, translated message. */
export function errorMessage(error) {
  if (!error) return t("errors.UNKNOWN_ERROR");
  const translated = t(`errors.${error.code}`);
  if (translated !== `errors.${error.code}`) return translated;
  return error.message || t("errors.UNKNOWN_ERROR");
}

/* ---------- pagination ---------- */
export function pagination({ page, page_size: pageSize, total }) {
  const pages = Math.ceil(total / pageSize);
  if (pages <= 1) return "";
  return html`
    <nav class="pagination" aria-label="${t("common.pagination")}">
      ${Array.from({ length: pages }, (_, i) => i + 1).map(
        (p) => html`<button type="button" data-page="${p}" class="${p === page ? "is-active" : ""}" aria-current="${p === page ? "page" : "false"}">${p}</button>`
      )}
    </nav>`;
}

/* ---------- toast ---------- */
export function toast(message, type = "info", timeout = 3500) {
  let region = document.querySelector(".toast-region");
  if (!region) {
    region = document.createElement("div");
    region.className = "toast-region";
    region.setAttribute("role", "status");
    region.setAttribute("aria-live", "polite");
    document.body.appendChild(region);
  }
  const el = document.createElement("div");
  el.className = `toast toast--${type}`;
  el.textContent = message;
  region.appendChild(el);
  setTimeout(() => el.remove(), timeout);
}

/* ---------- confirm dialog (native <dialog>) ---------- */
export function confirmDialog({ title, message, confirmText, danger = false }) {
  return new Promise((resolve) => {
    const dialog = document.createElement("dialog");
    dialog.className = "modal";
    dialog.innerHTML = `
      <h3 class="card__title"></h3>
      <p class="text-muted mb-0"></p>
      <div class="modal__actions">
        <button type="button" class="btn btn--ghost" data-action="cancel"></button>
        <button type="button" class="btn ${danger ? "btn--danger-soft" : "btn--primary"}" data-action="confirm"></button>
      </div>`;
    // textContent → safe even if the message contains user data
    dialog.querySelector("h3").textContent = title;
    dialog.querySelector("p").textContent = message;
    dialog.querySelector('[data-action="cancel"]').textContent = t("common.cancel");
    dialog.querySelector('[data-action="confirm"]').textContent = confirmText || t("common.confirm");

    const close = (value) => {
      dialog.close();
      dialog.remove();
      resolve(value);
    };
    dialog.addEventListener("click", (e) => {
      const action = e.target.closest("[data-action]")?.dataset.action;
      if (action) close(action === "confirm");
    });
    dialog.addEventListener("cancel", () => close(false));
    document.body.appendChild(dialog);
    dialog.showModal();
  });
}
