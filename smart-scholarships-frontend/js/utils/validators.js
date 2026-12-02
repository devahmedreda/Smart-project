/**
 * Client-side validation. These rules MIRROR the backend (Pydantic) rules —
 * they exist for fast feedback only; the backend must validate again.
 * Each validator returns an i18n key of the error, or "" when valid.
 */
import { CONFIG } from "../config.js";

export function required(value) {
  return String(value ?? "").trim() ? "" : "validation.required";
}

export function email(value) {
  if (required(value)) return "validation.required";
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(value).trim()) ? "" : "validation.email";
}

/** Strong password: 8+ chars, upper, lower, digit. */
export function strongPassword(value) {
  const v = String(value ?? "");
  if (!v) return "validation.required";
  const ok = v.length >= 8 && /[A-Z]/.test(v) && /[a-z]/.test(v) && /\d/.test(v);
  return ok ? "" : "validation.weakPassword";
}

export function sameAs(value, other) {
  return value === other ? "" : "validation.passwordMismatch";
}

export function gpa(value) {
  if (required(value)) return "validation.required";
  const n = Number(value);
  return n >= 0 && n <= CONFIG.GPA_MAX ? "" : "validation.gpaRange";
}

export function ielts(value) {
  if (value === "" || value === null || value === undefined) return "";
  const n = Number(value);
  return n >= 0 && n <= 9 ? "" : "validation.ieltsRange";
}

export function minLength(value, min) {
  return String(value ?? "").trim().length >= min ? "" : "validation.minLength";
}

export function url(value) {
  if (!value) return "";
  try {
    const u = new URL(value);
    return u.protocol === "http:" || u.protocol === "https:" ? "" : "validation.url";
  } catch {
    return "validation.url";
  }
}

export function futureDate(value) {
  if (required(value)) return "validation.required";
  return new Date(value).getTime() > Date.now() ? "" : "validation.futureDate";
}

/** CV file: PDF only + size limit. */
export function cvFile(file) {
  if (!file) return "validation.required";
  const isPdf = CONFIG.CV_ACCEPTED_TYPES.includes(file.type) || /\.pdf$/i.test(file.name);
  if (!isPdf) return "validation.pdfOnly";
  if (file.size > CONFIG.CV_MAX_SIZE_MB * 1024 * 1024) return "validation.fileTooLarge";
  return "";
}
