/**
 * Verifies translations: every key used in code/HTML exists in BOTH dictionaries,
 * and ar.js / en.js have exactly the same keys.
 *
 *   node tools/check-i18n.mjs
 *
 * Exit code 1 on any problem (usable in CI).
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const flatten = (obj, prefix = "") =>
  Object.entries(obj).flatMap(([k, v]) => (typeof v === "object" ? flatten(v, `${prefix}${k}.`) : [`${prefix}${k}`]));

const ar = new Set(flatten((await import(pathToFileURL(join(root, "js/i18n/ar.js")))).default));
const en = new Set(flatten((await import(pathToFileURL(join(root, "js/i18n/en.js")))).default));

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (["node_modules", ".git", "tools", "i18n", "i18n.js"].includes(name)) continue;
    const p = join(dir, name);
    statSync(p).isDirectory() ? walk(p, out) : /\.(js|html)$/.test(name) && out.push(p);
  }
  return out;
}

// Dynamic keys we build as `prefix.${value}` — checked by expanding the known value sets.
const DYNAMIC = {
  "degree.": ["Bachelor", "Master", "PhD"],
  "funding.": ["Full", "Partial"],
  "country.": ["UK", "DE", "US", "CA", "FR", "NL", "JP", "TR", "HU", "AU", "EU"],
  "major.": ["ComputerScience", "ArtificialIntelligence", "DataScience", "Engineering", "BusinessAdministration", "PublicPolicy", "Medicine", "Any"],
  "status.": ["Pending", "Shortlisted", "Accepted", "Rejected"],
  "status.review.": ["Pending", "Approved", "Rejected"],
  "sort.": ["newest", "deadline", "match"],
  "reason.": ["GPA_OK", "GPA_BELOW_MIN", "DEGREE_OK", "DEGREE_MISMATCH", "MAJOR_OK", "SKILLS_MATCHED", "SKILLS_MISSING", "PROFILE_INCOMPLETE"],
};

const used = new Map();
const add = (key, file) => key && !key.includes("${") && !key.endsWith(".html") && used.set(key, file);
for (const file of walk(root)) {
  const src = readFileSync(file, "utf8");
  for (const m of src.matchAll(/\bt(?:Optional)?\(\s*["'`]([\w.]+)["'`]/g)) add(m[1], file);
  for (const m of src.matchAll(/data-i18n(?:-[a-z-]+)?="([\w.]+)"/g)) add(m[1], file);
  for (const m of src.matchAll(/(?:labelKey|titleKey|successKey)\s*[:=]\s*["']([\w.]+)["']/g)) add(m[1], file);
  for (const m of src.matchAll(/\bt\(\s*["'`]([\w.]+\.)\$\{/g)) (DYNAMIC[m[1]] || []).forEach((v) => add(m[1] + v, file));
  // keys passed as plain strings in arrays/objects: "nav.home", "dashboard.tabRecommended" …
  for (const m of src.matchAll(/["']((?:nav|dashboard|admin|addScholarship|applicants|profile|home|auth|scholarship|scholarships)\.[A-Za-z0-9]+)["']/g)) add(m[1], file);
}

let failed = false;
const report = (title, list) => {
  if (list.length) {
    failed = true;
    console.error(`\n✗ ${title}`);
    list.forEach((l) => console.error("   " + l));
  }
};

report("Keys in ar.js but not en.js", [...ar].filter((k) => !en.has(k)));
report("Keys in en.js but not ar.js", [...en].filter((k) => !ar.has(k)));
report("Used in code but missing from ar.js", [...used].filter(([k]) => !ar.has(k)).map(([k, f]) => `${k}   (${f.replace(root, "")})`));

console.log(failed ? "\ni18n check FAILED" : `✓ i18n OK — ${ar.size} keys, ${used.size} used keys verified`);
process.exit(failed ? 1 : 0);
