/**
 * add-scholarship.html — publish a new scholarship, or edit one when opened as ?id=…
 * - POST  /scholarships        (verified providers only → 403 PROVIDER_NOT_VERIFIED otherwise)
 * - PATCH /scholarships/{id}   (owner only)
 * New scholarships go to admin review (review_status = Pending) before they appear in the catalogue.
 */
import { initPage } from "../app.js";
import { api } from "../api.js";
import { t } from "../i18n.js";
import { $, html, render, getParam, formToObject, setLoading, setFieldError, clearFormErrors } from "../utils/dom.js";
import { ROLES, COUNTRIES, DEGREES, FUNDING_TYPES, MAJORS } from "../config.js";
import * as v from "../utils/validators.js";
import { degreeLabel, majorLabel, countryLabel, toast, errorMessage } from "../components/ui.js";

const ctx = initPage({ page: "add-scholarship", roles: [ROLES.PROVIDER], titleKey: "addScholarship.title" });
const editId = getParam("id");
const form = $("#scholarship-form");

if (ctx) init();

async function init() {
  const fill = (sel, values, label) => render($(sel), html`<option value="">${t("common.choose")}</option>${values.map((x) => html`<option value="${x}">${label(x)}</option>`)}`);
  fill("#degree", DEGREES, degreeLabel);
  fill("#major", MAJORS, majorLabel);
  fill("#country", COUNTRIES, countryLabel);
  fill("#funding", FUNDING_TYPES, (f) => t(`funding.${f}`));

  // Gate: unverified providers can't publish (the backend enforces this too).
  let me;
  try {
    me = await api.auth.me();
  } catch {
    me = ctx.user;
  }
  if (!me.provider?.is_verified) {
    render($("#gate"), html`<div class="alert alert--warning">${t("addScholarship.notVerified")} <a href="provider-dashboard.html">${t("applicants.back")}</a></div>`);
    return;
  }
  form.hidden = false;

  if (editId) {
    document.title = `${t("addScholarship.editTitle")} — ${t("app.name")}`;
    $("h1").textContent = t("addScholarship.editTitle");
    try {
      const s = await api.scholarships.get(editId);
      form.title.value = s.title;
      form.target_degree.value = s.target_degree;
      form.required_major.value = s.required_major;
      form.min_gpa.value = s.min_gpa;
      form.funding_type.value = s.funding_type;
      form.country.value = s.country;
      form.deadline.value = String(s.deadline).slice(0, 10);
      form.description.value = s.description || "";
      form.requirements_text.value = s.requirements_text || "";
    } catch (error) {
      toast(errorMessage(error), "error");
    }
  }
  form.addEventListener("submit", onSubmit);
}

async function onSubmit(e) {
  e.preventDefault();
  clearFormErrors(form);
  const data = formToObject(form);

  const checks = [
    [form.title, v.required(data.title)],
    [form.target_degree, v.required(data.target_degree)],
    [form.required_major, v.required(data.required_major)],
    [form.min_gpa, v.gpa(data.min_gpa)],
    [form.funding_type, v.required(data.funding_type)],
    [form.country, v.required(data.country)],
    [form.deadline, editId ? v.required(data.deadline) : v.futureDate(data.deadline)],
    [form.requirements_text, v.required(data.requirements_text)],
  ];
  let invalid = false;
  checks.forEach(([input, err]) => {
    setFieldError(input, err && t(err));
    if (err) invalid = true;
  });
  if (invalid) return;

  const payload = {
    title: data.title,
    target_degree: data.target_degree,
    required_major: data.required_major,
    min_gpa: Number(data.min_gpa),
    funding_type: data.funding_type,
    country: data.country,
    deadline: `${data.deadline}T23:59:00Z`,
    description: data.description,
    requirements_text: data.requirements_text,
  };

  const btn = form.querySelector('button[type="submit"]');
  setLoading(btn, true);
  try {
    if (editId) await api.scholarships.update(editId, payload);
    else await api.scholarships.create(payload);
    toast(t(editId ? "addScholarship.updated" : "addScholarship.published"), "success");
    setTimeout(() => (window.location.href = "provider-dashboard.html"), 700);
  } catch (error) {
    setLoading(btn, false);
    if (error.code === "PROVIDER_NOT_VERIFIED") toast(t("errors.PROVIDER_NOT_VERIFIED"), "error");
    else toast(errorMessage(error), "error");
  }
}
