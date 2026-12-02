/**
 * Page bootstrap — every page script starts with:
 *
 *   import { initPage } from "../app.js";
 *   const ctx = initPage({ page: "student-dashboard", roles: ["Student"] });
 *   if (ctx) { ...page code... }
 *
 * Order matters:
 *   1) language + direction (so nothing renders in the wrong direction)
 *   2) role guard (redirects before any data is requested)
 *   3) header/footer + static translations
 */
import { initI18n, applyTranslations, t } from "./i18n.js";
import { requireRole, getCurrentUser } from "./auth.js";
import { renderHeader, renderFooter } from "./components/layout.js";
import { toast, errorMessage } from "./components/ui.js";

export function initPage({ page, roles = null, titleKey } = {}) {
  initI18n();

  const user = roles ? requireRole(roles) : getCurrentUser();
  if (roles && !user) return null; // redirecting

  renderHeader(page);
  renderFooter();
  applyTranslations(document);
  if (titleKey) document.title = `${t(titleKey)} — ${t("app.name")}`;

  // Last line of defense: an API error nobody caught → toast instead of a silent failure.
  window.addEventListener("unhandledrejection", (event) => {
    if (event.reason?.name === "ApiError") {
      event.preventDefault();
      toast(errorMessage(event.reason), "error");
    }
  });

  document.body.classList.add("is-ready");
  return { user };
}
