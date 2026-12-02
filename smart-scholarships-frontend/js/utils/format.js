/**
 * Formatting helpers. All of them respect the current UI language (ar / en)
 * through the built-in Intl API — no extra library needed.
 */
import { getLang } from "../i18n.js";
import { CONFIG } from "../config.js";

const locale = () => (getLang() === "ar" ? "ar-EG" : "en-GB");

/** "2026-11-30T00:00:00Z" → "30 نوفمبر 2026" / "30 Nov 2026" (latin digits for readability). */
export function formatDate(iso) {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(locale(), {
    day: "numeric",
    month: "short",
    year: "numeric",
    numberingSystem: "latn",
  }).format(date);
}

/** 15240 → "15,240" */
export function formatNumber(value) {
  return new Intl.NumberFormat("en-US").format(Number(value) || 0);
}

/** 92.456 → "92%" */
export function formatPercent(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return "—";
  return `${Math.round(Number(value))}%`;
}

/** 2411724 → "2.3 MB" */
export function formatFileSize(bytes) {
  const size = Number(bytes) || 0;
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(0)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

/** "high" | "medium" | "low" — used for CSS classes of match bars / rings. */
export function matchLevel(score) {
  const value = Number(score) || 0;
  if (value >= CONFIG.MATCH_THRESHOLDS.high) return "high";
  if (value >= CONFIG.MATCH_THRESHOLDS.medium) return "medium";
  return "low";
}

/** First letter for avatars. */
export function initial(name) {
  return String(name || "?").trim().charAt(0).toUpperCase() || "?";
}

/** Days left until a deadline (negative → passed). */
export function daysUntil(iso) {
  if (!iso) return null;
  const diff = new Date(iso).getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}
