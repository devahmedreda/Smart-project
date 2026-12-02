/**
 * provider-dashboard.html — scholarship provider overview.
 * - GET /providers/me/stats         → 4 stat cards
 * - GET /providers/me/scholarships  → table (edit / delete / applicants)
 * - Unverified providers see a banner and cannot publish (backend answers 403 PROVIDER_NOT_VERIFIED).
 */
import { initPage } from "../app.js";
import { api } from "../api.js";
import { t } from "../i18n.js";
import { $, html, render } from "../utils/dom.js";
import { ROLES } from "../config.js";
import { formatDate } from "../utils/format.js";
import { sidebar } from "../components/layout.js";
import { statCard, pill, emptyState, errorState, loadingBlock, toast, errorMessage, confirmDialog } from "../components/ui.js";

const ctx = initPage({ page: "provider-dashboard", roles: [ROLES.PROVIDER], titleKey: "nav.providerDashboard" });
let me = null;

if (ctx) init();

async function init() {
  render($("#stats"), html`${loadingBlock()}`);
  try {
    me = await api.auth.me(); // fresh verification state (not the cached one)
  } catch {
    me = ctx.user;
  }
  const org = me.provider?.organization_name || me.full_name;
  render(
    $("#sidebar"),
    sidebar({
      name: org,
      meta: me.provider?.is_verified ? t("dashboard.verified") : t("dashboard.notVerified"),
      avatarVariant: "warning",
      items: [
        { label: t("dashboard.myScholarships"), href: "provider-dashboard.html", active: true },
        { label: t("dashboard.newScholarship"), href: "add-scholarship.html" },
        { label: t("nav.scholarships"), href: "scholarships.html" },
      ],
    })
  );
  if (!me.provider?.is_verified) {
    render($("#verify-banner"), html`<div class="alert alert--warning mb-4">${t("dashboard.verifyBanner")}</div>`);
  }
  await Promise.allSettled([loadStats(), loadTable()]);
}

async function loadStats() {
  try {
    const s = await api.providers.myStats();
    render(
      $("#stats"),
      html`
        ${statCard(s.scholarships_count, t("dashboard.statScholarships"), "success")}
        ${statCard(s.applicants_count, t("dashboard.statApplicants"), "primary")}
        ${statCard(s.shortlisted_count, t("dashboard.statShortlisted"), "info")}
        ${statCard(s.accepted_count, t("dashboard.statAccepted"), "warning")}`
    );
  } catch (error) {
    render($("#stats"), "");
  }
}

async function loadTable() {
  const box = $("#table");
  render(box, loadingBlock());
  try {
    const { items } = await api.providers.myScholarships();
    if (!items.length) {
      return render(box, emptyState(t("dashboard.noScholarships"), "", html`<a class="btn btn--primary" href="add-scholarship.html">${t("dashboard.newScholarship")}</a>`));
    }
    render(
      box,
      html`
        <div class="table-wrap">
          <table class="table">
            <thead><tr>
              <th>${t("table.title")}</th><th>${t("table.applicants")}</th><th>${t("table.deadline")}</th>
              <th>${t("table.status")}</th><th>${t("table.actions")}</th>
            </tr></thead>
            <tbody>
              ${items.map((s) => html`
                <tr>
                  <td class="cell-title">${s.title}</td>
                  <td><a href="applicants.html?scholarshipId=${s.id}"><strong class="ltr">${s.applicants_count}</strong> ${t("table.applicantsLink")}</a></td>
                  <td class="date">${formatDate(s.deadline)}</td>
                  <td>${scholarshipStatus(s)}</td>
                  <td>
                    <div class="actions">
                      <a class="btn btn--ghost btn--sm" href="add-scholarship.html?id=${s.id}">${t("common.edit")}</a>
                      <button class="btn btn--danger-soft btn--sm" type="button" data-delete="${s.id}" data-title="${s.title}">${t("common.delete")}</button>
                    </div>
                  </td>
                </tr>`)}
            </tbody>
          </table>
        </div>`
    );
    box.querySelectorAll("[data-delete]").forEach((btn) => btn.addEventListener("click", () => onDelete(btn)));
  } catch (error) {
    render(box, errorState(error, "retry"));
    $("#retry")?.addEventListener("click", loadTable);
  }
}

function scholarshipStatus(s) {
  if (s.review_status === "Pending") return pill(t("status.review.Pending"), "warning");
  if (s.review_status === "Rejected") return pill(t("status.review.Rejected"), "danger");
  return s.is_active ? pill(t("status.active"), "success") : pill(t("status.closed"), "");
}

async function onDelete(btn) {
  const ok = await confirmDialog({
    title: t("dashboard.deleteTitle"),
    message: t("dashboard.deleteMessage", { title: btn.dataset.title }),
    confirmText: t("common.delete"),
    danger: true,
  });
  if (!ok) return;
  try {
    await api.scholarships.remove(btn.dataset.delete);
    toast(t("toast.deleted"), "success");
    loadTable();
    loadStats();
  } catch (error) {
    toast(errorMessage(error), "error");
  }
}
