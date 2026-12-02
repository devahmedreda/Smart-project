/**
 * auth.html — login + registration (student or provider).
 * Flow (from the project document):
 *   register → POST /auth/register → auto login → POST /auth/login → JWT saved → role dashboard
 */
import { initPage } from "../app.js";
import { api } from "../api.js";
import { t } from "../i18n.js";
import { $, $$, html, render, getParam, formToObject, setLoading, setFieldError, clearFormErrors, safeNextUrl } from "../utils/dom.js";
import { setSession, getCurrentUser, homeFor } from "../auth.js";
import { CONFIG, COUNTRIES, ROLES } from "../config.js";
import * as v from "../utils/validators.js";
import { countryLabel, errorMessage } from "../components/ui.js";

const ctx = initPage({ page: "auth", titleKey: "auth.tabLogin" });

const DEMO_ACCOUNTS = {
  student: { email: "ahmed@student.test", password: "Student@1234" },
  provider: { email: "chevening@provider.test", password: "Provider@1234" },
  admin: { email: "admin@smart.test", password: "Admin@1234" },
};

let role = ROLES.STUDENT;

if (ctx) {
  // Already logged in → go to the dashboard instead of showing the form.
  const existing = getCurrentUser();
  if (existing) window.location.replace(homeFor(existing.role));
  else init();
}

function init() {
  render($("#reg-country"), html`<option value="">${t("auth.chooseCountry")}</option>${COUNTRIES.map((c) => html`<option value="${c}">${countryLabel(c)}</option>`)}`);
  setMode(getParam("mode") === "register" ? "register" : "login");
  setRole(ROLES.STUDENT);

  $$("[data-mode]").forEach((btn) => btn.addEventListener("click", () => setMode(btn.dataset.mode)));
  $("#role-picker").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-role]");
    if (btn) setRole(btn.dataset.role);
  });
  $("#login-form").addEventListener("submit", onLogin);
  $("#register-form").addEventListener("submit", onRegister);

  if (CONFIG.DEMO_LOGIN && CONFIG.USE_MOCK) {
    $("#demo-box").hidden = false;
    $$("[data-demo]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const acc = DEMO_ACCOUNTS[btn.dataset.demo];
        login(acc.email, acc.password, btn);
      })
    );
  }
}

function setMode(mode) {
  const isLogin = mode === "login";
  $("#login-panel").hidden = !isLogin;
  $("#register-panel").hidden = isLogin;
  $("#tab-login").classList.toggle("is-active", isLogin);
  $("#tab-register").classList.toggle("is-active", !isLogin);
  $("#tab-login").setAttribute("aria-selected", String(isLogin));
  $("#tab-register").setAttribute("aria-selected", String(!isLogin));
  document.title = `${t(isLogin ? "auth.tabLogin" : "auth.tabRegister")} — ${t("app.name")}`;
}

function setRole(next) {
  role = next;
  $$("#role-picker [data-role]").forEach((b) => b.classList.toggle("is-active", b.dataset.role === next));
  $("#provider-fields").hidden = next !== ROLES.PROVIDER;
  $("#reg-name-label").textContent = t(next === ROLES.PROVIDER ? "auth.organizationName" : "auth.fullName");
}

function showFormError(el, message) {
  el.textContent = message;
  el.hidden = !message;
}

/* ---------------- login ---------------- */
async function onLogin(e) {
  e.preventDefault();
  const form = e.currentTarget;
  clearFormErrors(form);
  showFormError($("#login-error"), "");
  const data = formToObject(form);

  const emailErr = v.email(data.email);
  const passErr = v.required(data.password);
  setFieldError(form.email, emailErr && t(emailErr));
  setFieldError(form.password, passErr && t(passErr));
  if (emailErr || passErr) return;

  await login(data.email, data.password, form.querySelector('button[type="submit"]'));
}

async function login(email, password, button) {
  setLoading(button, true);
  try {
    const session = await api.auth.login(email, password);
    setSession(session);
    const next = safeNextUrl(getParam("next"), "");
    window.location.href = next || homeFor(session.user.role);
  } catch (error) {
    setLoading(button, false);
    showFormError($("#login-error"), errorMessage(error));
  }
}

/* ---------------- register ---------------- */
async function onRegister(e) {
  e.preventDefault();
  const form = e.currentTarget;
  clearFormErrors(form);
  showFormError($("#register-error"), "");
  const data = formToObject(form);
  const isProvider = role === ROLES.PROVIDER;

  const checks = [
    [form.full_name, v.required(data.full_name)],
    [form.email, v.email(data.email)],
    [form.password, v.strongPassword(data.password)],
    [form.confirm, v.sameAs(data.confirm, data.password)],
  ];
  if (isProvider) {
    checks.push([form.country, v.required(data.country)], [form.official_website, v.url(data.official_website)]);
  }
  let invalid = false;
  checks.forEach(([input, err]) => {
    setFieldError(input, err && t(err));
    if (err) invalid = true;
  });
  if (invalid) return;

  const payload = { full_name: data.full_name, email: data.email, password: data.password, role };
  if (isProvider) {
    payload.organization_name = data.full_name;
    payload.country = data.country;
    payload.official_website = data.official_website || "";
  }

  const button = form.querySelector('button[type="submit"]');
  setLoading(button, true);
  try {
    await api.auth.register(payload);
    await login(data.email, data.password, button);
  } catch (error) {
    setLoading(button, false);
    if (error.code === "EMAIL_EXISTS") setFieldError(form.email, t("errors.EMAIL_EXISTS"));
    else if (error.code === "WEAK_PASSWORD") setFieldError(form.password, t("errors.WEAK_PASSWORD"));
    else showFormError($("#register-error"), errorMessage(error));
  }
}
