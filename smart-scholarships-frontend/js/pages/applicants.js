/**
 * applicants.html?scholarshipId=… — applicants of ONE scholarship, ranked by AI match score (desc).
 * - GET   /scholarships/{id}/applicants?status=
 * - PATCH /applications/{id}/status  { status }  → Accept / Reject / Shortlist
 * The server returns the list already sorted; we never re-sort on the client.
 */
import { initPage } from "../app.js";
import { api } from "../api.js";
import { t } from "../i18n.js";
import { $, html, render, getParam } from "../utils/dom.js";
import { ROLES, APPLICATION_STATUS } from "../config.js";
import { majorLabel, matchText, statusBadge, pill, emptyState, errorState, loadingBlock, toast, errorMessage } from "../components/ui.js";

const ctx = initPage({ page: "applicants", roles: [ROLES.PROVIDER], titleKey: "applicants.title" });
const scholarshipId = getParam("scholarshipId");
let filter = "";

if (ctx) {
  if (!scholarshipId) window.location.replace("provider-dashboard.html");
  else init();
}

function init() {
  render(
    $("#status-filter"),
    html`<option value="">${t("applicants.allStatuses")}</option>${Object.values(APPLICATION_STATUS).map((s) => html`<option value="${s}">${t(`status.${s}`)}</option>`)}`
  );
  $("#status-filter").addEventListener("change", (e) => {
    filter = e.target.value;
    load();
  });
  load();
}

async function load() {
  const box = $("#table");
  render(box, loadingBlock());
  try {
    const data = await api.scholarships.applicants(scholarshipId, { status: filter });
    $("#title").textContent = t("applicants.heading", { title: data.scholarship.title });
    document.title = `${t("applicants.title")} — ${data.scholarship.title}`;
    render(
      $("#counts"),
      html`
        ${pill(`${t("status.Accepted")}: ${data.counts.Accepted}`, "success")}
        ${pill(`${t("status.Shortlisted")}: ${data.counts.Shortlisted}`, "info")}
        ${pill(`${t("status.Pending")}: ${data.counts.Pending}`, "warning")}
        ${pill(`${t("status.Rejected")}: ${data.counts.Rejected}`, "danger")}`
    );

    if (!data.items.length) return render(box, emptyState(t("applicants.empty")));

    render(
      box,
      html`
        <div class="table-wrap">
          <table class="table">
            <thead><tr>
              <th>#</th><th>${t("table.student")}</th><th>${t("table.gpa")}</th><th>${t("table.major")}</th>
              <th>${t("table.ielts")}</th><th>${t("table.aiMatch")}</th><th>${t("table.status")}</th><th>${t("table.decision")}</th>
            </tr></thead>
            <tbody>
              ${data.items.map((a, i) => html`
                <tr>
                  <td class="ltr">${i + 1}</td>
                  <td class="cell-title">${a.full_name}<div class="text-xs text-muted" dir="ltr" style="text-align:start">${a.email}</div></td>
                  <td class="ltr">${a.gpa ?? "—"}</td>
                  <td>${a.major ? majorLabel(a.major) : "—"}</td>
                  <td class="ltr">${a.english_score ?? "—"}</td>
                  <td>${matchText(a.ai_match_score)}</td>
                  <td>${statusBadge(a.status)}</td>
                  <td>
                    <div class="actions">
                      <button class="btn btn--primary btn--sm" type="button" data-id="${a.application_id}" data-status="Accepted" ${a.status === "Accepted" ? html`disabled` : ""}>${t("applicants.accept")}</button>
                      <button class="btn btn--ghost btn--sm" type="button" data-id="${a.application_id}" data-status="Shortlisted" ${a.status === "Shortlisted" ? html`disabled` : ""}>${t("applicants.shortlist")}</button>
                      <button class="btn btn--danger-soft btn--sm" type="button" data-id="${a.application_id}" data-status="Rejected" ${a.status === "Rejected" ? html`disabled` : ""}>${t("applicants.reject")}</button>
                    </div>
                  </td>
                </tr>`)}
            </tbody>
          </table>
        </div>`
    );
    box.querySelectorAll("[data-status]").forEach((btn) => btn.addEventListener("click", () => setStatus(btn)));
  } catch (error) {
    if (error.status === 403 || error.status === 404) {
      render(box, emptyState(t("errors.NOT_FOUND"), "", html`<a class="btn btn--primary" href="provider-dashboard.html">${t("applicants.back")}</a>`));
    } else {
      render(box, errorState(error, "retry"));
      $("#retry")?.addEventListener("click", load);
    }
  }
}

async function setStatus(btn) {
  btn.disabled = true;
  try {
    await api.applications.setStatus(btn.dataset.id, btn.dataset.status);
    toast(t("applicants.updated"), "success");
    load();
  } catch (error) {
    btn.disabled = false;
    toast(errorMessage(error), "error");
  }
}
