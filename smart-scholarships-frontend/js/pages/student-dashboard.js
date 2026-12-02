/**
 * student-dashboard.html — overview for students.
 * Tabs: recommended (GET /students/recommendations) · my applications (GET /students/applications) · saved.
 * Stats are computed from the same responses, so no extra endpoint is needed.
 */
import { initPage } from "../app.js";
import { api } from "../api.js";
import { t } from "../i18n.js";
import { $, $$, html, render } from "../utils/dom.js";
import { ROLES } from "../config.js";
import { formatDate, formatPercent } from "../utils/format.js";
import { sidebar } from "../components/layout.js";
import { scholarshipCard, statCard, statusBadge, matchText, emptyState, errorState, loadingCards, countryLabel } from "../components/ui.js";

const ctx = initPage({ page: "student-dashboard", roles: [ROLES.STUDENT], titleKey: "nav.studentDashboard" });
let activeTab = "recommended";
const state = { profile: null, recommended: null, applications: null, saved: null };

if (ctx) init();

async function init() {
  render($("#welcome"), html`${t("dashboard.welcome", { name: ctx.user.full_name.split(" ")[0] })}`);
  drawSidebar();
  drawStats();
  drawTabs();
  await Promise.allSettled([loadProfile(), loadTab("recommended"), prefetchApplications()]);
}

/** The "applications" stat card needs the count even before the tab is opened. */
async function prefetchApplications() {
  try {
    state.applications = await api.students.applications();
    drawStats();
  } catch {
    /* the tab shows the error when opened */
  }
}

function drawSidebar() {
  const completion = state.profile?.completion;
  render(
    $("#sidebar"),
    sidebar({
      name: ctx.user.full_name,
      meta: completion != null ? t("dashboard.profileComplete", { n: completion }) : ctx.user.email,
      items: [
        { label: t("dashboard.tabRecommended"), tab: "recommended", active: activeTab === "recommended" },
        { label: t("dashboard.tabApplications"), tab: "applications", active: activeTab === "applications" },
        { label: t("dashboard.tabSaved"), tab: "saved", active: activeTab === "saved" },
        { label: t("dashboard.editProfile"), href: "student-profile.html" },
        { label: t("dashboard.browseAll"), href: "scholarships.html" },
      ],
    })
  );
  $$("#sidebar [data-tab]").forEach((b) => b.addEventListener("click", () => switchTab(b.dataset.tab)));
}

function drawStats() {
  const recs = state.recommended?.items;
  const apps = state.applications?.items;
  const best = recs?.length ? Math.max(...recs.map((r) => r.match.match_score)) : null;
  render(
    $("#stats"),
    html`
      ${statCard(state.profile ? `${state.profile.completion}%` : "—", t("dashboard.statProfile"), "success")}
      ${statCard(apps ? apps.length : "—", t("dashboard.statApplications"))}
      ${statCard(recs ? recs.length : "—", t("dashboard.statMatches"), "info")}
      ${statCard(best != null ? formatPercent(best) : "—", t("dashboard.statBest"), "primary")}`
  );
}

function drawTabs() {
  const tabs = [
    ["recommended", "dashboard.tabRecommended"],
    ["applications", "dashboard.tabApplications"],
    ["saved", "dashboard.tabSaved"],
  ];
  render(
    $("#tabs"),
    tabs.map(([key, label]) => html`<button type="button" role="tab" class="tab ${activeTab === key ? "is-active" : ""}" data-tab="${key}" aria-selected="${activeTab === key}">${t(label)}</button>`)
  );
  $$("#tabs [data-tab]").forEach((b) => b.addEventListener("click", () => switchTab(b.dataset.tab)));
}

function switchTab(tab) {
  activeTab = tab;
  drawTabs();
  drawSidebar();
  loadTab(tab);
}

async function loadProfile() {
  try {
    state.profile = await api.students.getProfile();
    drawSidebar();
    drawStats();
  } catch {
    /* non-critical */
  }
}

async function loadTab(tab) {
  const panel = $("#panel");
  if (state[tab]) return drawPanel(tab);
  render(panel, html`<div class="grid grid-2">${loadingCards(2)}</div>`);
  try {
    state[tab] =
      tab === "recommended" ? await api.students.recommendations({ page: 1, page_size: 12 })
      : tab === "applications" ? await api.students.applications()
      : await api.students.savedScholarships();
    drawStats();
    if (activeTab === tab) drawPanel(tab);
  } catch (error) {
    render(panel, errorState(error, "retry"));
    $("#retry")?.addEventListener("click", () => loadTab(tab));
  }
}

function drawPanel(tab) {
  const panel = $("#panel");
  const data = state[tab];

  if (tab === "applications") {
    return render(
      panel,
      data.items.length
        ? html`
            <div class="table-wrap">
              <table class="table">
                <thead><tr>
                  <th>${t("table.scholarship")}</th><th>${t("table.provider")}</th><th>${t("table.appliedAt")}</th>
                  <th>${t("table.match")}</th><th>${t("table.status")}</th>
                </tr></thead>
                <tbody>
                  ${data.items.map((a) => html`
                    <tr>
                      <td class="cell-title"><a href="scholarship.html?id=${a.scholarship_id}">${a.scholarship_title}</a></td>
                      <td>${a.provider_name} • ${countryLabel(a.country)}</td>
                      <td class="date">${formatDate(a.applied_at)}</td>
                      <td>${matchText(a.ai_match_score)}</td>
                      <td>${statusBadge(a.status)}</td>
                    </tr>`)}
                </tbody>
              </table>
            </div>`
        : emptyState(t("dashboard.noApplications"), t("dashboard.noApplicationsHint"), html`<a class="btn btn--primary" href="scholarships.html">${t("dashboard.browseAll")}</a>`)
    );
  }

  if (!data.items.length) {
    const needProfile = tab === "recommended";
    return render(
      panel,
      emptyState(
        t(tab === "recommended" ? "dashboard.noRecommendations" : "dashboard.noSaved"),
        needProfile ? t("dashboard.noRecommendationsHint") : "",
        needProfile ? html`<a class="btn btn--primary" href="student-profile.html">${t("match.completeProfile")}</a>` : ""
      )
    );
  }
  render(panel, html`<div class="grid grid-2">${data.items.map((s) => scholarshipCard(s))}</div>`);
}
