/**
 * admin-dashboard.html — platform stats, provider verification, scholarship review.
 * - GET   /admin/stats
 * - GET   /admin/providers?verified=false   +  PATCH /admin/providers/{id}/verify
 * - GET   /admin/scholarships?review=Pending +  PATCH /admin/scholarships/{id}/review
 * Charts are plain CSS (no chart library) — see .bar-chart in components.css.
 */
import { initPage } from "../app.js";
import { api } from "../api.js";
import { t } from "../i18n.js";
import { $, $$, html, render } from "../utils/dom.js";
import { ROLES } from "../config.js";
import { formatDate, formatNumber } from "../utils/format.js";
import { statCard, pill, emptyState, errorState, loadingBlock, toast, errorMessage, countryLabel } from "../components/ui.js";

const ctx = initPage({ page: "admin-dashboard", roles: [ROLES.ADMIN], titleKey: "nav.adminDashboard" });
let tab = "stats";

if (ctx) {
  drawTabs();
  load();
}

function drawTabs(counts = {}) {
  const tabs = [
    ["stats", t("admin.tabStats")],
    ["providers", `${t("admin.tabProviders")}${counts.providers ? ` (${counts.providers})` : ""}`],
    ["review", `${t("admin.tabReview")}${counts.review ? ` (${counts.review})` : ""}`],
  ];
  render($("#tabs"), tabs.map(([key, label]) => html`<button type="button" role="tab" class="tab ${tab === key ? "is-active" : ""}" data-tab="${key}" aria-selected="${tab === key}">${label}</button>`));
  $$("#tabs [data-tab]").forEach((b) => b.addEventListener("click", () => {
    tab = b.dataset.tab;
    drawTabs(counts);
    load();
  }));
}

async function load() {
  const panel = $("#panel");
  render(panel, loadingBlock());
  try {
    if (tab === "stats") await drawStats();
    else if (tab === "providers") await drawProviders();
    else await drawReview();
  } catch (error) {
    render(panel, errorState(error, "retry"));
    $("#retry")?.addEventListener("click", load);
  }
}

async function drawStats() {
  const s = await api.admin.stats();
  drawTabs({ providers: s.pending_providers_count, review: s.pending_scholarships_count });
  const max = Math.max(1, ...s.monthly_applications.map((m) => m.count));
  const total = Math.max(1, s.match_distribution.high + s.match_distribution.medium + s.match_distribution.low);
  const dist = [
    ["high", "admin.distHigh", "var(--match-high)"],
    ["medium", "admin.distMedium", "var(--match-medium)"],
    ["low", "admin.distLow", "var(--match-low)"],
  ];

  render(
    $("#panel"),
    html`
      <div class="stats-grid">
        ${statCard(s.students_count, t("admin.statStudents"))}
        ${statCard(s.scholarships_count, t("admin.statScholarships"), "success")}
        ${statCard(s.applications_count, t("admin.statApplications"), "primary")}
        ${statCard(s.pending_providers_count, t("admin.statPending"), "warning")}
      </div>
      <div class="grid grid-2 dash-section">
        <section class="card">
          <h2 class="card__title">${t("admin.monthly")}</h2>
          <div class="bar-chart" role="img" aria-label="${t("admin.monthly")}">
            ${s.monthly_applications.map((m) => html`
              <div class="bar-chart__col">
                <span class="bar-chart__value">${formatNumber(m.count)}</span>
                <div class="bar-chart__bar" style="height:${Math.round((m.count / max) * 100)}%"></div>
                <span class="bar-chart__label ltr">${m.month.slice(2)}</span>
              </div>`)}
          </div>
        </section>
        <section class="card">
          <h2 class="card__title">${t("admin.distribution")}</h2>
          ${dist.map(([key, label, color]) => {
            const pct = Math.round((s.match_distribution[key] / total) * 100);
            return html`
              <div class="dist-row">
                <div class="dist-row__head"><span>${t(label)}</span><strong class="ltr">${pct}% (${s.match_distribution[key]})</strong></div>
                <div class="progress"><div class="progress__bar" style="width:${pct}%;background:${color}"></div></div>
              </div>`;
          })}
        </section>
      </div>`
  );
}

async function drawProviders() {
  const { items } = await api.admin.providers({ verified: "false" });
  if (!items.length) return render($("#panel"), emptyState(t("admin.noPendingProviders")));
  render(
    $("#panel"),
    html`
      <div class="table-wrap">
        <table class="table">
          <thead><tr><th>${t("table.organization")}</th><th>${t("table.country")}</th><th>${t("table.website")}</th><th>${t("table.email")}</th><th>${t("table.actions")}</th></tr></thead>
          <tbody>
            ${items.map((p) => html`
              <tr>
                <td class="cell-title">${p.organization_name}</td>
                <td>${countryLabel(p.country)}</td>
                <td class="ltr">${p.official_website ? html`<a href="${p.official_website}" target="_blank" rel="noopener noreferrer">${p.official_website}</a>` : "—"}</td>
                <td class="ltr">${p.email}</td>
                <td><div class="actions">
                  <button class="btn btn--primary btn--sm" type="button" data-verify="${p.id}">${t("admin.verify")}</button>
                </div></td>
              </tr>`)}
          </tbody>
        </table>
      </div>`
  );
  $$("[data-verify]").forEach((btn) => btn.addEventListener("click", () => act(btn, () => api.admin.verifyProvider(btn.dataset.verify, true), "admin.verified")));
}

async function drawReview() {
  const { items } = await api.admin.scholarships({ review: "Pending" });
  if (!items.length) return render($("#panel"), emptyState(t("admin.noPendingReview")));
  render(
    $("#panel"),
    html`
      <div class="table-wrap">
        <table class="table">
          <thead><tr><th>${t("table.title")}</th><th>${t("table.organization")}</th><th>${t("table.deadline")}</th><th>${t("table.status")}</th><th>${t("table.actions")}</th></tr></thead>
          <tbody>
            ${items.map((s) => html`
              <tr>
                <td class="cell-title"><a href="scholarship.html?id=${s.id}">${s.title}</a></td>
                <td>${s.provider_name}</td>
                <td class="date">${formatDate(s.deadline)}</td>
                <td>${pill(t("status.review.Pending"), "warning")}</td>
                <td><div class="actions">
                  <button class="btn btn--primary btn--sm" type="button" data-review="${s.id}" data-value="Approved">${t("admin.approve")}</button>
                  <button class="btn btn--danger-soft btn--sm" type="button" data-review="${s.id}" data-value="Rejected">${t("admin.rejectReview")}</button>
                </div></td>
              </tr>`)}
          </tbody>
        </table>
      </div>`
  );
  $$("[data-review]").forEach((btn) => btn.addEventListener("click", () => act(btn, () => api.admin.reviewScholarship(btn.dataset.review, btn.dataset.value), "admin.reviewed")));
}

async function act(btn, fn, successKey) {
  btn.disabled = true;
  try {
    await fn();
    toast(t(successKey), "success");
    tab === "stats" ? load() : (await load(), refreshCounts());
  } catch (error) {
    btn.disabled = false;
    toast(errorMessage(error), "error");
  }
}

async function refreshCounts() {
  try {
    const s = await api.admin.stats();
    drawTabs({ providers: s.pending_providers_count, review: s.pending_scholarships_count });
  } catch {
    /* non-critical */
  }
}
