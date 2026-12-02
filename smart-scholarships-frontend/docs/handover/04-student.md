# Handover 04 — Student pages

## What was done
- `student-profile.html`: completion bar, degree/major/GPA/IELTS form with validation, skills chips (add/remove), **PDF-only drag-and-drop CV upload with progress**, extracted-text preview, save → dashboard.
- `student-dashboard.html`: sidebar, 4 stats, tabs **Recommended / My applications / Saved**.
- Client rules mirroring the backend: PDF only, max 5 MB, GPA 0–4, IELTS 0–9.

## Files
`student-profile.html student-dashboard.html` · `js/pages/student-profile.js student-dashboard.js` · `js/utils/validators.js`

## How to try it
Demo student → *Edit profile* → upload any PDF (mock extracts fake skills) → save → Recommended tab (sorted by match) → My applications. Try a `.txt` file and a file > 5 MB to see the errors. A newly registered student has an empty profile → recommendations are empty with a call-to-action.

## Needs from the backend
`GET/PUT /students/profile` (incl. `completion`), `POST /students/cv-upload` (multipart `file`; returns `extracted_cv_text`, `skills`, `completion`; errors `415/413/422 SCANNED_PDF`), `GET /students/recommendations` (eligible only, sorted by score, with `match`), `GET /students/applications`, saved-scholarships.
Rules the backend must enforce: apply requires degree + GPA + CV; `student_id` from the token only.

## Known issues / notes
- Figma shows "IELTS" only; other English tests are not supported yet (decision pending).
- Skills are editable in the UI; the backend should accept the edited list in `PUT /students/profile`.

## Next
Handover 05 — provider pages.
