/**
 * DOM helpers + a tiny SAFE templating function.
 *
 * SECURITY: any value interpolated with html`...` is HTML-escaped automatically,
 * so data coming from the API (names, CV text, scholarship descriptions…) can never
 * inject <script> or HTML (XSS). Only values wrapped in raw() are inserted as-is —
 * use raw() ONLY for markup we generated ourselves.
 */

export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

const RAW = Symbol("raw-html");

/** Marks a string as trusted HTML (never pass API data directly to raw()). */
export function raw(value) {
  return { [RAW]: true, value: String(value ?? "") };
}

const ESCAPE_MAP = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;", "`": "&#96;" };

export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"'`]/g, (ch) => ESCAPE_MAP[ch]);
}

function toHtml(value) {
  if (value === null || value === undefined || value === false) return "";
  if (Array.isArray(value)) return value.map(toHtml).join("");
  if (typeof value === "object" && value[RAW]) return value.value;
  return escapeHtml(value);
}

/**
 * Tagged template: html`<p>${userName}</p>` → escaped, nestable markup.
 * Arrays are joined, so html`<ul>${items.map(i => html`<li>${i}</li>`)}</ul>` works.
 */
export function html(strings, ...values) {
  let out = strings[0];
  values.forEach((value, i) => {
    out += toHtml(value) + strings[i + 1];
  });
  return raw(out);
}

/** Replaces the content of `el` with a template returned by html``. */
export function render(el, template) {
  if (!el) return;
  el.innerHTML = toHtml(template);
}

/** Reads query-string params: getParam("id"). */
export function getParam(name) {
  return new URLSearchParams(window.location.search).get(name);
}

/** Returns form values as a plain object (multi-value fields → arrays when `multi` lists them). */
export function formToObject(form, multi = []) {
  const data = new FormData(form);
  const out = {};
  for (const [key, value] of data.entries()) {
    if (multi.includes(key)) {
      (out[key] ||= []).push(value);
    } else {
      out[key] = typeof value === "string" ? value.trim() : value;
    }
  }
  multi.forEach((key) => (out[key] ||= []));
  return out;
}

/** Toggles a loading spinner on a button and disables it. */
export function setLoading(button, isLoading) {
  if (!button) return;
  button.classList.toggle("is-loading", isLoading);
  button.disabled = isLoading;
}

/** Shows / clears an inline field error under an input (expects .field wrapper + .field__error). */
export function setFieldError(input, message) {
  const field = input?.closest(".field");
  if (!field) return;
  field.classList.toggle("has-error", Boolean(message));
  const slot = field.querySelector(".field__error");
  if (slot) slot.textContent = message || "";
  input.setAttribute("aria-invalid", message ? "true" : "false");
}

export function clearFormErrors(form) {
  $$(".field.has-error", form).forEach((field) => {
    field.classList.remove("has-error");
    const slot = field.querySelector(".field__error");
    if (slot) slot.textContent = "";
  });
}

/** Only allows same-site relative paths (prevents open-redirect via ?next=https://evil.com). */
export function safeNextUrl(value, fallback) {
  if (!value) return fallback;
  if (/^[a-z0-9-]+\.html(\?[^\s]*)?$/i.test(value)) return value;
  return fallback;
}
