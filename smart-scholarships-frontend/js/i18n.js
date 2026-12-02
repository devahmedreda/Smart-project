/**
 * Minimal i18n (Arabic RTL + English LTR) — no library.
 *
 * - Static text in HTML:  <h1 data-i18n="home.heroTitle"></h1>
 *   Also: data-i18n-placeholder, data-i18n-aria-label, data-i18n-title (title attribute).
 * - Dynamic text in JS:   t("toast.saved")  /  t("home.count", { n: 5 })
 * - Switching language stores the choice and reloads the page — simplest way to make sure
 *   every component re-renders in the new language and direction.
 */
import { CONFIG } from "./config.js";
import ar from "./i18n/ar.js";
import en from "./i18n/en.js";

const DICTIONARIES = { ar, en };
const SUPPORTED = ["ar", "en"];

export function getLang() {
  try {
    const saved = localStorage.getItem(CONFIG.STORAGE_KEYS.lang);
    if (SUPPORTED.includes(saved)) return saved;
  } catch {
    /* storage blocked → default */
  }
  return "ar";
}

export function setLang(lang) {
  if (!SUPPORTED.includes(lang)) return;
  try {
    localStorage.setItem(CONFIG.STORAGE_KEYS.lang, lang);
  } catch {
    /* ignore */
  }
  window.location.reload();
}

export const isRtl = () => getLang() === "ar";

function lookup(dict, key) {
  return key.split(".").reduce((node, part) => (node == null ? undefined : node[part]), dict);
}

/** Translate a key. Falls back to Arabic, then to the key itself (so missing keys are visible). */
export function t(key, params = {}) {
  const value = lookup(DICTIONARIES[getLang()], key) ?? lookup(ar, key);
  if (typeof value !== "string") return key;
  return value.replace(/\{(\w+)\}/g, (_, name) => (params[name] ?? `{${name}}`));
}

/** Like t() but returns "" instead of the key when missing (useful for optional labels). */
export function tOptional(key, params) {
  const out = t(key, params);
  return out === key ? "" : out;
}

/** Fills every [data-i18n*] element under root. */
export function applyTranslations(root = document) {
  root.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  root.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    el.setAttribute("placeholder", t(el.dataset.i18nPlaceholder));
  });
  root.querySelectorAll("[data-i18n-aria-label]").forEach((el) => {
    el.setAttribute("aria-label", t(el.dataset.i18nAriaLabel));
  });
  root.querySelectorAll("[data-i18n-title]").forEach((el) => {
    el.setAttribute("title", t(el.dataset.i18nTitle));
  });
}

/** Sets <html lang/dir> — called first on every page. */
export function initI18n() {
  const lang = getLang();
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
}
