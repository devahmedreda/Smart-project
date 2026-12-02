/**
 * Shared layout: header (role-aware navigation), footer and dashboard sidebar.
 * Every page has <div id="app-header"></div> and <div id="app-footer"></div>;
 * this file fills them, so the header/footer exist in ONE place only.
 */
import { html, render, $ } from "../utils/dom.js";
import { t, getLang, setLang } from "../i18n.js";
import { getCurrentUser, logout } from "../auth.js";
import { ROLES, CONFIG } from "../config.js";
import { initial } from "../utils/format.js";

/** Navigation links per role. `key` is matched against <body data-page>. */
function navLinks(user) {
  const guest = [
    { key: "index", href: "index.html", label: "nav.home" },
    { key: "scholarships", href: "scholarships.html", label: "nav.scholarships" },
    { key: "student-profile", href: "student-profile.html", label: "nav.cvChecker" },
  ];
  if (!user) return guest;
  switch (user.role) {
    case ROLES.STUDENT:
      return [...guest, { key: "student-dashboard", href: "student-dashboard.html", label: "nav.studentDashboard" }];
    case ROLES.PROVIDER:
      return [
        { key: "provider-dashboard", href: "provider-dashboard.html", label: "nav.providerDashboard" },
        { key: "add-scholarship", href: "add-scholarship.html", label: "nav.addScholarship" },
        { key: "scholarships", href: "scholarships.html", label: "nav.scholarships" },
      ];
    case ROLES.ADMIN:
      return [
        { key: "admin-dashboard", href: "admin-dashboard.html", label: "nav.adminDashboard" },
        { key: "scholarships", href: "scholarships.html", label: "nav.scholarships" },
      ];
    default:
      return guest;
  }
}

export function renderHeader(activePage) {
  const user = getCurrentUser();
  const links = navLinks(user);
  const otherLang = getLang() === "ar" ? "en" : "ar";

  const linkTpl = (l) =>
    html`<a href="${l.href}" class="${l.key === activePage ? "is-active" : ""}" ${l.key === activePage ? html`aria-current="page"` : ""}>${t(l.label)}</a>`;

  render(
    $("#app-header"),
    html`
      <header class="site-header">
        <div class="container site-header__inner">
          <a class="brand" href="index.html">
            <span class="brand__logo" aria-hidden="true">AI</span>
            <span>${t("app.name")}</span>
          </a>
          <nav class="site-nav" aria-label="${t("nav.main")}">${links.map(linkTpl)}</nav>
          <div class="site-header__actions">
            <button type="button" class="btn btn--ghost btn--sm" id="lang-toggle" lang="${otherLang}">${t("nav.switchLang")}</button>
            ${user
              ? html`<button type="button" class="btn btn--outline btn--sm hide-mobile" id="logout-btn">${t("nav.logout")}</button>`
              : html`
                  <a class="btn btn--outline btn--sm hide-mobile" href="auth.html">${t("nav.login")}</a>
                  <a class="btn btn--primary btn--sm hide-mobile" href="auth.html?mode=register">${t("nav.register")}</a>`}
            <button type="button" class="nav-toggle" id="nav-toggle" aria-expanded="false" aria-controls="mobile-nav" aria-label="${t("nav.menu")}">☰</button>
          </div>
        </div>
        <nav class="container mobile-nav" id="mobile-nav" aria-label="${t("nav.main")}">
          ${links.map(linkTpl)}
          ${user
            ? html`<a href="#" id="logout-link">${t("nav.logout")}</a>`
            : html`<a href="auth.html">${t("nav.login")}</a><a href="auth.html?mode=register">${t("nav.register")}</a>`}
        </nav>
      </header>
      ${CONFIG.USE_MOCK ? html`<div class="container"><p class="text-xs text-muted mt-2 mb-0" data-mock-banner>● ${t("app.mockMode")}</p></div>` : ""}`
  );

  $("#lang-toggle").addEventListener("click", () => setLang(otherLang));
  $("#nav-toggle").addEventListener("click", (e) => {
    const nav = $("#mobile-nav");
    const open = nav.classList.toggle("is-open");
    e.currentTarget.setAttribute("aria-expanded", String(open));
  });
  const onLogout = (e) => {
    e.preventDefault();
    logout();
  };
  $("#logout-btn")?.addEventListener("click", onLogout);
  $("#logout-link")?.addEventListener("click", onLogout);
}

export function renderFooter() {
  render($("#app-footer"), html`<footer class="site-footer"><div class="container">© ${new Date().getFullYear()} ${t("app.name")} — ${t("app.footer")}</div></footer>`);
}

/**
 * Dashboard sidebar.
 * @param {{name:string, meta:string, avatar?:string, avatarVariant?:string,
 *          items:{label:string, href?:string, tab?:string, active?:boolean}[]}} opts
 *   items with `tab` render as <button data-tab> (handled by the page), others as links.
 */
export function sidebar({ name, meta, avatar, avatarVariant = "", items }) {
  return html`
    <aside class="sidebar">
      <div class="sidebar__profile">
        <div class="sidebar__avatar ${avatarVariant ? `sidebar__avatar--${avatarVariant}` : ""}" aria-hidden="true">${avatar || initial(name)}</div>
        <div>
          <div class="sidebar__name">${name}</div>
          <div class="sidebar__meta">${meta}</div>
        </div>
      </div>
      <nav class="sidebar__nav">
        ${items.map((item) =>
          item.tab
            ? html`<button type="button" data-tab="${item.tab}" class="${item.active ? "is-active" : ""}">${item.label}</button>`
            : html`<a href="${item.href}" class="${item.active ? "is-active" : ""}">${item.label}</a>`
        )}
      </nav>
    </aside>`;
}
