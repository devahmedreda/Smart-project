/**
 * scholarships.html — public catalogue with search, filters, sort and pagination.
 * The filter state lives in the URL (?q=&country=&degree=…), so results are shareable
 * and the browser back button works.
 */
import { initPage } from "../app.js";
import { api } from "../api.js";
import { t } from "../i18n.js";
import { $, $$, html, render } from "../utils/dom.js";
import { COUNTRIES, DEGREES, FUNDING_TYPES, MAJORS, CONFIG, ROLES } from "../config.js";
import { scholarshipCard, loadingCards, emptyState, errorState, pagination, countryLabel, degreeLabel, majorLabel } from "../components/ui.js";

const ctx = initPage({ page: "scholarships", titleKey: "scholarships.title" });
const isStudent = ctx?.user?.role === ROLES.STUDENT;

if (ctx) {
  buildFilters();
  readStateIntoForm();
  bindEvents();
  load();
}

function buildFilters() {
  render($("#f-country"), html`<option value="">${t("filters.allCountries")}</option>${COUNTRIES.map((c) => html`<option value="${c}">${countryLabel(c)}</option>`)}`);
  render($("#f-major"), html`<option value="">${t("filters.allMajors")}</option>${MAJORS.filter((m) => m !== "Any").map((m) => html`<option value="${m}">${majorLabel(m)}</option>`)}`);
  render($("#f-degree"), DEGREES.map((d) => html`<label class="check"><input type="checkbox" name="degree" value="${d}" /> ${degreeLabel(d)}</label>`));
  render($("#f-funding"), FUNDING_TYPES.map((f) => html`<label class="check"><input type="checkbox" name="funding" value="${f}" /> ${t(`funding.${f}`)}</label>`));

  const sorts = ["newest", "deadline", ...(isStudent ? ["match"] : [])];
  render($("#sort"), sorts.map((s) => html`<option value="${s}">${t(`sort.${s}`)}</option>`));
}

/** URL → form controls */
function readStateIntoForm() {
  const params = new URLSearchParams(window.location.search);
  $("#q").value = params.get("q") || "";
  $("#f-country").value = params.get("country") || "";
  $("#f-major").value = params.get("major") || "";
  const degrees = params.getAll("degree");
  const funding = params.getAll("funding");
  $$('input[name="degree"]').forEach((el) => (el.checked = degrees.includes(el.value)));
  $$('input[name="funding"]').forEach((el) => (el.checked = funding.includes(el.value)));
  $("#sort").value = params.get("sort") || (isStudent ? "match" : "newest");
}

/** form controls → query object */
function currentQuery(page = 1) {
  return {
    q: $("#q").value.trim(),
    country: $("#f-country").value,
    major: $("#f-major").value,
    degree: $$('input[name="degree"]:checked').map((el) => el.value),
    funding: $$('input[name="funding"]:checked').map((el) => el.value),
    sort: $("#sort").value,
    page,
    page_size: CONFIG.PAGE_SIZE,
  };
}

function pushUrl(query) {
  const params = new URLSearchParams();
  Object.entries(query).forEach(([k, v]) => {
    if (k === "page_size") return;
    if (Array.isArray(v)) v.forEach((x) => params.append(k, x));
    else if (v !== "" && !(k === "page" && v === 1)) params.append(k, v);
  });
  history.replaceState(null, "", `${location.pathname}${params.toString() ? `?${params}` : ""}`);
}

function bindEvents() {
  const submit = (e) => {
    e.preventDefault();
    load(1);
  };
  $("#filters-form").addEventListener("submit", submit);
  $("#search-form").addEventListener("submit", submit);
  $("#sort").addEventListener("change", () => load(1));
  $("#reset-filters").addEventListener("click", () => {
    $("#filters-form").reset();
    $("#q").value = "";
    load(1);
  });
  $("#pager").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-page]");
    if (!btn) return;
    load(Number(btn.dataset.page));
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

async function load(page = Number(new URLSearchParams(location.search).get("page")) || 1) {
  const query = currentQuery(page);
  pushUrl(query);
  render($("#results"), loadingCards(4));
  render($("#pager"), "");
  $("#results-count").textContent = "";

  try {
    const result = await api.scholarships.list(query);
    $("#results-count").textContent = t("scholarships.count", { n: result.total });
    render(
      $("#results"),
      result.items.length ? result.items.map((s) => scholarshipCard(s)) : emptyState(t("scholarships.empty"), t("scholarships.emptyHint"))
    );
    render($("#pager"), pagination(result));
  } catch (error) {
    render($("#results"), errorState(error, "retry-list"));
    $("#retry-list")?.addEventListener("click", () => load(page));
  }
}
