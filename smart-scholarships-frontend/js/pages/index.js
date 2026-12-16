/** index.html — landing page: hero search, platform numbers, featured scholarships. */
import { initPage } from "../app.js";
import { api } from "../api.js";
import { t } from "../i18n.js";
import { $, html, render } from "../utils/dom.js";
import { COUNTRIES, DEGREES } from "../config.js";
import { scholarshipCard, statCard, loadingCards, emptyState, errorState, countryLabel, degreeLabel } from "../components/ui.js";

const ctx = initPage({ page: "index", titleKey: "nav.home" });

if (ctx) {
  fillSearchSelects();
  renderStats();
  loadFeatured();
}

function fillSearchSelects() {
  render(
    $("#hero-country"),
    html`<option value="">${t("filters.allCountries")}</option>${COUNTRIES.map((c) => html`<option value="${c}">${countryLabel(c)}</option>`)}`
  );
  render(
    $("#hero-degree"),
    html`<option value="">${t("filters.anyDegree")}</option>${DEGREES.map((d) => html`<option value="${d}">${degreeLabel(d)}</option>`)}`
  );
}

/** Show live counts from the public API; use dashes if the API is offline. */
function renderStats() {
  render(
    $("#home-stats"),
    html`
      ${statCard("—", t("home.statScholarships"))}
      ${statCard("—", t("home.statProviders"))}
      ${statCard("100", t("home.statMatchScale"), "primary")}
      ${statCard(t("home.stat3Steps"), t("home.statSteps"))}`
  );
  api.public.stats().then((stats) => {
    render(
      $("#home-stats"),
      html`
        ${statCard(stats.scholarships_count, t("home.statScholarships"))}
        ${statCard(stats.providers_count, t("home.statProviders"))}
        ${statCard("100", t("home.statMatchScale"), "primary")}
        ${statCard(t("home.stat3Steps"), t("home.statSteps"))}`
    );
  }).catch(() => {});
}

async function loadFeatured() {
  const target = $("#featured");
  render(target, loadingCards(3));
  try {
    const sort = ctx.user?.role === "Student" ? "match" : "newest";
    const { items } = await api.scholarships.list({ page: 1, page_size: 3, sort });
    render(target, items.length ? items.map((s) => scholarshipCard(s)) : emptyState(t("scholarships.empty")));
  } catch (error) {
    render(target, errorState(error, "retry-featured"));
    $("#retry-featured")?.addEventListener("click", loadFeatured);
  }
}
