/**
 * student-profile.html — academic profile + CV upload.
 * - GET  /students/profile        → fill the form
 * - PUT  /students/profile        → save degree / major / GPA / English / skills
 * - POST /students/cv-upload      → multipart PDF → backend extracts text + known skills for matching
 * The "completion" percentage comes from the backend response (same rule the apply endpoint enforces).
 */
import { initPage } from "../app.js";
import { api } from "../api.js";
import { t } from "../i18n.js";
import { $, html, render, formToObject, setLoading, setFieldError, clearFormErrors } from "../utils/dom.js";
import { DEGREES, MAJORS, ROLES } from "../config.js";
import { formatFileSize } from "../utils/format.js";
import * as v from "../utils/validators.js";
import { degreeLabel, majorLabel, errorState, toast, errorMessage } from "../components/ui.js";

const ctx = initPage({ page: "student-profile", roles: [ROLES.STUDENT], titleKey: "profile.title" });
let profile = null;
let skills = [];

if (ctx) load();

async function load() {
  try {
    profile = await api.students.getProfile();
    skills = [...(profile.skills || [])];
    draw();
  } catch (error) {
    render($("#profile-body"), errorState(error, "retry"));
    $("#retry")?.addEventListener("click", load);
  }
}

function setCompletion(value) {
  const pct = Math.max(0, Math.min(100, Number(value) || 0));
  $("#completion-value").textContent = `${pct}%`;
  $("#completion-fill").style.width = `${pct}%`;
  $("#completion-bar").setAttribute("aria-valuenow", String(pct));
}

function draw() {
  setCompletion(profile.completion);
  render(
    $("#profile-body"),
    html`
      <form class="card form" id="profile-form" novalidate>
        <div class="form-row">
          <div class="field">
            <label class="field__label" for="degree"><span>${t("profile.degree")}</span> <span class="req">*</span></label>
            <select class="select" id="degree" name="degree_level" required>
              <option value="">${t("common.choose")}</option>
              ${DEGREES.map((d) => html`<option value="${d}" ${profile.degree_level === d ? html`selected` : ""}>${degreeLabel(d)}</option>`)}
            </select>
            <div class="field__error" role="alert"></div>
          </div>
          <div class="field">
            <label class="field__label" for="major"><span>${t("profile.major")}</span> <span class="req">*</span></label>
            <select class="select" id="major" name="major" required>
              <option value="">${t("common.choose")}</option>
              ${MAJORS.filter((m) => m !== "Any").map((m) => html`<option value="${m}" ${profile.major === m ? html`selected` : ""}>${majorLabel(m)}</option>`)}
            </select>
            <div class="field__error" role="alert"></div>
          </div>
        </div>

        <div class="form-row">
          <div class="field">
            <label class="field__label" for="gpa"><span>${t("profile.gpa")}</span> <span class="req">*</span></label>
            <input class="input" id="gpa" name="gpa" type="number" step="0.01" min="0" max="4" dir="ltr" value="${profile.gpa ?? ""}" required />
            <div class="field__hint">${t("profile.gpaHint")}</div>
            <div class="field__error" role="alert"></div>
          </div>
          <div class="field">
            <label class="field__label" for="english">${t("profile.english")}</label>
            <input class="input" id="english" name="english_score" type="number" step="0.5" min="0" max="9" dir="ltr" value="${profile.english_score ?? ""}" />
            <div class="field__error" role="alert"></div>
          </div>
        </div>

        <!-- Skills (chips). Extracted automatically from the CV; the student can add / remove. -->
        <div class="field">
          <label class="field__label" for="skill-input">${t("profile.skills")}</label>
          <div class="chips" id="skills" aria-live="polite"></div>
          <div class="flex gap-2">
            <input class="input" id="skill-input" type="text" maxlength="40" dir="ltr" placeholder="${t("profile.addSkill")}" />
            <button class="btn btn--ghost" type="button" id="add-skill">${t("common.add")}</button>
          </div>
        </div>

        <!-- CV upload -->
        <div class="field">
          <span class="field__label">${t("profile.cvUpload")}</span>
          <label class="dropzone" id="dropzone" for="cv-file">
            <strong class="dropzone__title">${t("profile.dropTitle")}</strong>
            <span class="text-sm text-muted">${t("profile.dropHint", { mb: 5 })}</span>
          </label>
          <input class="sr-only" id="cv-file" type="file" accept="application/pdf,.pdf" />
          <div class="progress" id="upload-progress" hidden><div class="progress__bar" id="upload-fill" style="width:0"></div></div>
          <div class="field__error" id="cv-error" role="alert"></div>
          <div id="cv-card"></div>
        </div>

        <div class="field">
          <label class="field__label" for="cv-text">${t("profile.extractedText")}</label>
          <textarea class="textarea" id="cv-text" rows="5" readonly dir="auto" placeholder="${t("profile.extractedPlaceholder")}">${profile.extracted_cv_text || ""}</textarea>
        </div>

        <div class="form-actions">
          <button class="btn btn--primary btn--lg" type="submit">${t("profile.saveAndShow")}</button>
          <a class="btn btn--ghost btn--lg" href="student-dashboard.html">${t("common.cancel")}</a>
        </div>
      </form>`
  );

  drawSkills();
  drawCvCard();
  bind();
}

function drawSkills() {
  render(
    $("#skills"),
    skills.map((s, i) => html`<span class="chip">${s}<button type="button" data-remove="${i}" aria-label="${t("common.remove")}">×</button></span>`)
  );
}

function drawCvCard() {
  render(
    $("#cv-card"),
    profile.cv_file_name
      ? html`
          <div class="file-card">
            <div>
              <div class="file-card__name">${profile.cv_file_name}</div>
              <div class="text-xs text-muted ltr">${formatFileSize(profile.cv_file_size)} • PDF</div>
            </div>
            <span class="pill pill--success">✓ ${t("profile.analyzed")}</span>
          </div>`
      : ""
  );
}

function addSkill() {
  const input = $("#skill-input");
  const value = input.value.trim();
  if (value && !skills.some((s) => s.toLowerCase() === value.toLowerCase()) && skills.length < 30) {
    skills.push(value);
    drawSkills();
  }
  input.value = "";
  input.focus();
}

function bind() {
  $("#add-skill").addEventListener("click", addSkill);
  $("#skill-input").addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addSkill();
    }
  });
  $("#skills").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-remove]");
    if (!btn) return;
    skills.splice(Number(btn.dataset.remove), 1);
    drawSkills();
  });

  const dropzone = $("#dropzone");
  const input = $("#cv-file");
  input.addEventListener("change", () => input.files[0] && uploadCv(input.files[0]));
  ["dragenter", "dragover"].forEach((ev) =>
    dropzone.addEventListener(ev, (e) => {
      e.preventDefault();
      dropzone.classList.add("is-dragover");
    })
  );
  ["dragleave", "drop"].forEach((ev) =>
    dropzone.addEventListener(ev, (e) => {
      e.preventDefault();
      dropzone.classList.remove("is-dragover");
    })
  );
  dropzone.addEventListener("drop", (e) => e.dataTransfer.files[0] && uploadCv(e.dataTransfer.files[0]));

  $("#profile-form").addEventListener("submit", onSave);
}

async function uploadCv(file) {
  const errorEl = $("#cv-error");
  errorEl.textContent = "";
  const problem = v.cvFile(file); // PDF only + size limit (same rules as the backend)
  if (problem) {
    errorEl.textContent = t(problem, { mb: 5 });
    return;
  }
  const bar = $("#upload-progress");
  bar.hidden = false;
  $("#upload-fill").style.width = "0";
  try {
    const result = await api.students.uploadCv(file, (pct) => ($("#upload-fill").style.width = `${pct}%`));
    Object.assign(profile, result);
    skills = [...(result.skills || skills)];
    $("#cv-text").value = result.extracted_cv_text || "";
    setCompletion(result.completion);
    drawSkills();
    drawCvCard();
    toast(t("profile.uploadSuccess"), "success");
  } catch (error) {
    errorEl.textContent = error.code === "SCANNED_PDF" ? t("errors.SCANNED_PDF") : errorMessage(error);
  } finally {
    bar.hidden = true;
    $("#cv-file").value = "";
  }
}

async function onSave(e) {
  e.preventDefault();
  const form = e.currentTarget;
  clearFormErrors(form);
  const data = formToObject(form);

  const checks = [
    [form.degree_level, v.required(data.degree_level)],
    [form.major, v.required(data.major)],
    [form.gpa, v.gpa(data.gpa)],
    [form.english_score, v.ielts(data.english_score)],
  ];
  let invalid = false;
  checks.forEach(([input, err]) => {
    setFieldError(input, err && t(err));
    if (err) invalid = true;
  });
  if (invalid) return;

  const btn = form.querySelector('button[type="submit"]');
  setLoading(btn, true);
  try {
    profile = await api.students.updateProfile({
      degree_level: data.degree_level,
      major: data.major,
      gpa: Number(data.gpa),
      english_score: data.english_score === "" ? null : Number(data.english_score),
      skills,
    });
    toast(t("profile.saved"), "success");
    window.location.href = "student-dashboard.html";
  } catch (error) {
    setLoading(btn, false);
    if (error.fields?.gpa) setFieldError(form.gpa, error.fields.gpa);
    else toast(errorMessage(error), "error");
  }
}
