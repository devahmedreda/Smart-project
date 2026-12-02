# شرح الكود (Explanation Code) — الواجهة الأمامية لمنصة المنح الذكية

> الملف ده ليك أنت (مش للـ repo). بيشرح البروجكت اتعمل إزاي، وكل ملف بيعمل إيه، **وليه** اخترنا كل حاجة.
> مكانه برا فولدر البروجكت عمدًا. الأسماء اللي بين `` هي أسماء ملفات حقيقية في `smart-scholarships-frontend/`.

---

## 1) فكرة المشروع في دقيقة

منصة بتربط الطلاب بالمنح الدولية:
- **الطالب** بيرفع الـ CV (PDF) ويدخل بياناته الأكاديمية، والنظام بيحسب **نسبة توافق** بينه وبين كل منحة.
- **الجهة المانحة** بتنشر منح وتشوف المتقدمين **مرتبين بنسبة التوافق** وتقبل أو ترفض.
- **المشرف (Admin)** بيوثّق الجهات المانحة ويراجع المنح.

أنا (الـ Frontend) مسؤول عن كل اللي المستخدم بيشوفه: 10 شاشات، والاتصال بالـ API. الحسابات الذكية (استخراج النص من الـ PDF، حساب التشابه) بتتعمل في الـ Backend/AI، **مش** في المتصفح.

---

## 2) الـ Stack وليه اخترناه

| الاختيار | ليه؟ |
|---|---|
| **HTML5 + CSS3 + JavaScript (ES6 modules) + Fetch** | ده المطلوب حرفيًا في وثيقة المشروع. بسيط، خفيف، مفيش أدوات build، وسهل نقسّمه بين أعضاء التيم. أي حد يفتح الملف يفهمه. |
| **من غير framework (React/Vue)** | الوثيقة طلبت كده، وبيقلل التعقيد. الثمن: بنكتب شوية كود يدوي (زي الـ templating)، وعوّضناه بدوال مساعدة صغيرة. |
| **ES Modules (`import`/`export`)** | بدل ما نحط كل الكود في ملف واحد أو نحمّل scripts بترتيب معين، كل ملف بيستورد اللي محتاجه. أوضح وأسهل في الصيانة. (بيحتاج سيرفر؛ مش بيشتغل من `file://`.) |
| **Fetch API** | موجود في المتصفح، مفيش مكتبة زي axios. |
| **nginx + Docker** | عشان أي حد في التيم يشغّل المشروع بأمر واحد، وبنفس النتيجة على كل الأجهزة. |
| **خط Cairo** | خط عربي واضح وبيدعم اللاتيني كمان. |

---

## 3) البروجكت اتعمل إزاي (الترتيب اللي اتبع)

1. **قراءة الـ requirements + الـ Figma.** من الوثيقة طلعنا الأدوار (Student/Provider/Admin) والـ APIs ومسار الطالب. من الـ Figma طلعنا 10 شاشات (الأسماء بتاعتها بقت أسماء ملفات الـ HTML).
2. **استخراج الـ Design Tokens** من التصميم (الألوان، الخط، المسافات) وحطيناها في `css/tokens.css`. كل CSS بعد كده بيستخدم متغيرات (`var(--color-primary)`) بدل قيم مكتوبة يدويًا.
3. **الأساس:** الـ reset والـ layout والمكونات (`base.css`, `layout.css`, `components.css`) + نظام اللغات والـ RTL + الـ header/footer المشتركين.
4. **الـ Core:** `config.js` و`api.js` و`auth.js` — العقل اللي بيكلم الـ Backend ويدير الجلسة.
5. **الـ Mock Backend** (`js/mocks/`): Backend وهمي جوه المتصفح بيرد بنفس شكل الـ API الحقيقي. ده خلّانا نبني ونجرّب كل الشاشات من غير ما نستنى الـ Backend (ده نفس الحل اللي الوثيقة اقترحته لخطر "تأخر الواجهة").
6. **الشاشات:** العامة → الطالب → الجهة المانحة → المشرف.
7. **Docker.**
8. **الاختبار في متصفح حقيقي** وإصلاح الأخطاء (مشاكل اتجاه التواريخ، إلخ).
9. **التوثيق** (`docs/`) و**الـ Handover** لكل مرحلة (`docs/handover/`).

---

## 4) هيكل الملفات

```
smart-scholarships-frontend/
├── index.html … admin-dashboard.html   ← 10 صفحات
├── css/        tokens · base · layout · components · pages
├── js/
│   ├── env.js        إعدادات وقت التشغيل
│   ├── config.js     الثوابت والـ enums
│   ├── api.js        ★ الملف الوحيد اللي بيكلم الـ Backend
│   ├── auth.js       التوكن والصلاحيات
│   ├── i18n.js       الترجمة والاتجاه
│   ├── app.js        initPage(): نقطة بداية كل صفحة
│   ├── components/   ui.js · layout.js
│   ├── utils/        dom.js · format.js · validators.js
│   ├── mocks/        server.js · seed.js
│   ├── pages/        سكريبت لكل صفحة
│   └── i18n/         ar.js · en.js
├── assets/ docker/ tools/ docs/
```

**ليه صفحة HTML لكل شاشة + سكريبت لكل صفحة؟** عشان كل شاشة مستقلة (لو حد كسر صفحة، الباقي شغال)، ويتقسموا بسهولة بين الناس، ونفس الفكرة اللي الوثيقة وصفتها (`/frontend` فيه HTML و`/css` و`/js`).

---

## 5) شرح الملفات المهمة (من الأساس للأعلى)

### 5.1 `js/env.js` و`js/config.js` — الإعدادات
- `env.js` سكريبت **عادي** (مش module) بيعرّف `window.__ENV__ = { API_BASE_URL, USE_MOCK, DEMO_LOGIN }`. بيتحمّل **قبل** أي module، فالقيم جاهزة.
- **ليه ملف منفصل؟** عشان Docker يقدر **يعيد كتابته** وقت التشغيل من متغيرات البيئة. كده نفس الـ image تشتغل mock أو على Backend حقيقي من غير ما نعمل build تاني.
- `config.js` بيقرا منه ويصدّر `CONFIG` (مجمّد بـ `Object.freeze` عشان محدش يغيّره بالغلط) + الـ enums: `ROLES`, `APPLICATION_STATUS`, `DEGREES`… **القيم دي لازم تطابق الـ Backend حرف بحرف** (حالة الأحرف مهمة)، فهي متجمعة في مكان واحد.

### 5.2 `js/utils/dom.js` — الـ templating الآمن (مهم جدًا للأمان)
المشكلة: لو بنيت HTML بـ `innerHTML = "<p>" + name + "</p>"` وفي `name` كود خبيث → **XSS**.
الحل: دالة `html` (tagged template):
```js
html`<p>${user.name}</p>`   // user.name بيتعمله escape تلقائيًا
```
- كل قيمة بتتحول: `<` ← `&lt;` وهكذا (`escapeHtml`).
- المصفوفات بتتجمّع (`items.map(...)`).
- `raw()` هي الاستثناء الوحيد: بنستخدمها لـ HTML إحنا كتبناه (مش جاي من الـ API).
- بالإضافة: `render(el, template)` و`getParam()` و`formToObject()` و`setFieldError()` و`safeNextUrl()` (بيمنع **open redirect**: بيقبل بس صفحات `.html` من نفس الموقع في `?next=`).

### 5.3 `js/utils/validators.js` و`format.js`
- **validators:** نفس قواعد الـ Backend (كلمة مرور قوية، GPA من 0 لـ 4، PDF فقط وحد أقصى 5MB…). بترجّع **مفتاح ترجمة** للخطأ أو `""` لو سليم. ده للتجربة السريعة للمستخدم بس — **الـ Backend لازم يتحقق تاني** (لأن أي حد يقدر يتخطى الواجهة).
- **format:** تواريخ وأرقام عن طريق `Intl` المدمج في المتصفح (مفيش مكتبة). `matchLevel()` بتحدد لون النسبة (≥80 أخضر، 60–79 برتقالي، غير كده أحمر).

### 5.4 `js/i18n.js` + `i18n/ar.js` + `en.js` — اللغات
- `t("key", {param})` بتجيب الترجمة. لو المفتاح مش موجود في الإنجليزي بتجرّب العربي، وبعدها بترجّع المفتاح نفسه (عشان الغلط يبان).
- في الـ HTML: `data-i18n="home.title"`. في الـ JS: `t(...)`.
- تغيير اللغة بيحفظها في `localStorage` ويعمل **reload**. ليه؟ لأنه أبسط طريقة مضمونة إن كل مكوّن يتعاد رسمه بالاتجاه واللغة الصح، بدل ما نتتبع كل عنصر.
- `tools/check-i18n.mjs` بيفحص إن كل مفتاح مستخدم موجود في اللغتين (وإن اللغتين متطابقتين).

### 5.5 الـ RTL
- `initI18n()` بيظبط `<html lang dir>`.
- الـ CSS بيستخدم **Logical Properties** (`margin-inline-start` بدل `margin-left`، `text-align: start`، `inset-inline-end`…). السبب: نفس الكود بيشتغل في العربي والإنجليزي من غير نسختين من الـ CSS.
- الأرقام والإيميلات داخل الجمل العربية بنلفّها بـ `.ltr`، والتواريخ بـ `.date` (`unicode-bidi: plaintext`) عشان "30 نوفمبر 2026" ما تتلخبطش.

### 5.6 `js/auth.js` — الجلسة والصلاحيات
- التوكن (JWT) بيتحفظ في `localStorage` (قرار الوثيقة) وبيتبعت `Authorization: Bearer <token>`.
- `decodeJwt()` بتفك الـ payload (base64url → JSON) عشان نقرا `role` و`exp`. **ده للعرض فقط**؛ مفيش تحقق من التوقيع في الـ Frontend (مش ممكن ولا مطلوب). الأمان الحقيقي في الـ Backend.
- `requireRole(["Student"])`: لو مفيش توكن → `auth.html?next=...`، ولو الدور غلط → لوحة دوره. (**الحماية هنا شكلية**؛ الـ Backend هو اللي بيمنع فعليًا.)
- مفاتيح الـ `localStorage` كلها بـ prefix `ssp.` عشان ما تتعارضش مع حاجة تانية.
- **تنبيه أمان:** تخزين الـ JWT في `localStorage` معرّض لو حصل XSS. عشان كده الـ templating بيعمل escape، ومفيش inline scripts، وفي headers أمان في nginx.

### 5.7 `js/api.js` — ★ قلب الاتصال بالـ Backend
- **ملف واحد بس بيكلم الـ Backend.** لو مسار اتغير نعدله هنا بس. كل الـ endpoints متجمعة في كائن `api` (`api.scholarships.list(...)`).
- `request()` بيعمل: يبني الـ URL والـ query (القيم الفاضية بتتشال، والمصفوفات بتتكرر `?degree=A&degree=B`)، يحط الـ Token و`Accept-Language`، timeout (20 ثانية) بـ `AbortController`، يعالج `204` ورد غير JSON.
- **أخطاء موحّدة:** أي خطأ بيتحوّل لـ `ApiError {status, code, message, fields}`. بيفهم شكل FastAPI (`{detail: "..."}` و`422` اللي `detail` فيه قائمة بالحقول).
- **401** على طلب محمي → مسح الجلسة وتحويل لصفحة الدخول تلقائيًا.
- رفع الـ CV بيستخدم `XMLHttpRequest` مش `fetch` — لأن `fetch` مفيهوش حدث تقدّم الرفع (progress bar).
- لو `USE_MOCK` شغال بيستدعي `mocks/server.js` **بنفس معالجة الأخطاء** — فسلوك الواجهة واحد في الحالتين.

### 5.8 `js/mocks/` — الـ Backend الوهمي
- `seed.js`: بيانات تجريبية (مستخدمين، جهات، 10 منح، طلبات).
- `server.js`: بيطبّق نفس العقد: نفس المسارات والـ status codes وأكواد الأخطاء، وفحص الأدوار والملكية (403)، وتوكن شبه JWT، وصيغة تطابق مبسّطة (30 نقطة للـ GPA + 70 للتشابه). البيانات بتتحفظ في `localStorage` فتفضل بعد الـ refresh.
- **ليه مهم؟** (1) مش بنستنى الـ Backend. (2) بيشتغل كـ **مواصفة قابلة للتشغيل** للـ Backend يشوف منها شكل الردود. (3) للديمو.
- **مهم نقوله بصراحة:** الحساب هنا **وهمي** (كلمات مفتاحية)؛ الحساب الحقيقي بالـ embeddings في الـ AI engine.

### 5.9 `js/app.js` — `initPage()` (أول سطر في كل صفحة)
الترتيب مقصود:
1. اللغة والاتجاه (عشان مفيش وميض باتجاه غلط).
2. حارس الدور (يحوّل **قبل** أي طلب بيانات).
3. رسم الـ header/footer وتطبيق الترجمات.
4. معالج `unhandledrejection`: أي `ApiError` ما حدّش مسكه يظهر كـ toast بدل ما يفشل بصمت.

### 5.10 `js/components/`
- `ui.js`: مكوّنات صغيرة بترجّع `html`: `scholarshipCard`, `statusBadge`, `matchRing`, `matchBar`, `statCard`, حالات `loading/empty/error`, `pagination`, `toast`, و`confirmDialog` (بيستخدم عنصر `<dialog>` الأصلي).
  - **`reasonText()`**: الـ Backend بيرجّع أسباب التوافق كـ **كود + params** (`SKILLS_MISSING` + قائمة المهارات) مش جملة، والواجهة بتترجمها. ده بيخلّي نفس الرد يظهر بالعربي والإنجليزي.
  - `errorMessage()`: بتترجم `error.code` من مفاتيح `errors.*`.
- `layout.js`: الـ header (روابط حسب الدور + زر اللغة + قائمة الموبايل)، الـ footer، و`sidebar()` للـ dashboards. كلهم في **مكان واحد** بدل ما نكرر الـ HTML في 10 صفحات.

### 5.11 الـ CSS
- `tokens.css`: كل القيم الخام. تغيير الثيم = تعديل ملف واحد.
- `base.css`: reset وخطوط وأدوات صغيرة.
- `layout.css`: **Mobile-first** (الأساس للموبايل، والـ media queries بتضيف التخطيط الكبير عند 640 و960px). الـ sticky header، الـ sidebar، الـ grids.
- `components.css`: تسمية BEM-lite (`.s-card__title`، `.btn--primary`). حلقة النسبة (`.ring`) مبنية بـ `conic-gradient` وقيمتها متغير CSS `--value` — مفيش مكتبة رسم. الرسم البياني في لوحة المشرف أعمدة CSS بسيطة.
- `pages.css`: أجزاء خاصة بصفحات معينة.

---

## 6) شرح كل صفحة باختصار (ملفها + اللي بتعمله + ليه)

| الصفحة | الفكرة |
|---|---|
| `index.html` / `pages/index.js` | Hero + بحث سريع (بيبعت لـ `scholarships.html` بـ query) + أرقام + 3 منح مميزة. الأرقام **ثابتة** حاليًا. |
| `scholarships.html` | بحث وفلاتر وترتيب وصفحات. **حالة الفلاتر في الـ URL** (`replaceState`) → الرابط يتشارك والـ back/refresh يشتغلوا. والفرز والتقسيم **من الـ Backend** مش من المتصفح. |
| `scholarship.html` | `GET /scholarships/{id}`. لو طالب: حلقة النسبة + تفصيل (30/70) + أسباب ✓ ونقاط ضعف !، وفورم التقديم. الوثيقة نبّهت إن "الدرجة رقم من غير تفسير" مشكلة، فعرضنا التفسير. |
| `auth.html` | تابات دخول/تسجيل. بعد التسجيل بنعمل **login تلقائي**. أزرار الدخول التجريبي ظاهرة بس في الـ mock. |
| `student-profile.html` | بياناتي الأكاديمية + رفع CV بالسحب والإفلات (PDF فقط، 5MB) + المهارات كـ chips. نسبة الاكتمال جاية من الـ Backend. |
| `student-dashboard.html` | إحصائيات + تابات: المقترحة / طلباتي / المحفوظة. الإحصائيات بتتحسب من نفس الردود (مفيش endpoint زيادة). |
| `provider-dashboard.html` | بانر لو الجهة مش موثّقة + جدول منحي (تعديل/حذف بـ confirm). |
| `add-scholarship.html` | نشر **وتعديل** (`?id=`) في نفس الصفحة. المنحة الجديدة بتستنى اعتماد المشرف. |
| `applicants.html` | متقدمو منحة واحدة **مرتبين بالدرجة** (ترتيب الـ Backend) + قبول/قائمة مختصرة/رفض. |
| `admin-dashboard.html` | إحصاءات + توثيق الجهات + مراجعة المنح. |

**أنماط متكررة في كل صفحة بتجيب بيانات:** (1) skeleton أثناء التحميل (2) حالة فاضية بدعوة لإجراء (3) حالة خطأ بزر "إعادة المحاولة" (4) المحتوى. ده بيخلّي الواجهة ما تبانش "مكسورة" لو الشبكة بطيئة.

---

## 7) أمان الواجهة (نقاط للمناقشة)

1. **XSS:** الـ `html` template بيعمل escape؛ مفيش `eval` ولا inline script.
2. **JWT في localStorage:** قرار الوثيقة؛ عيبه معروف (XSS)، وبدايله cookie httpOnly لو الـ Backend دعمها.
3. **Open redirect:** `safeNextUrl()`.
4. **الصلاحيات:** الواجهة بتخفي وتحوّل بس؛ **الـ Backend هو اللي بيفرض** (Dependency للأدوار + فحص الملكية + `student_id` من التوكن).
5. **رفع الملفات:** الفحص عندنا للتجربة؛ الفحص الحقيقي (magic bytes، الحجم) عند الـ Backend.
6. **روابط خارجية:** `rel="noopener noreferrer"`.
7. **headers في nginx:** `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`.

---

## 8) Docker — إزاي ولوه

- `Dockerfile`: `nginx:alpine` + نسخ الصفحات. **مفيش build step** فالـ image صغيرة وبتتبني في ثواني.
- `docker/40-generate-env-js.sh`: nginx الرسمي بيشغّل أي `.sh` في `/docker-entrypoint.d/` قبل ما يبدأ. السكريبت بيكتب `env.js` من متغيرات البيئة. (واجهتنا مشكلة فعلية: `sed` في busybox بيرمي السطر اللي مفيهوش newline، فقيمة `API_BASE_URL` كانت بتطلع فاضية — اتصلحت.)
- **وضعين للربط بالـ Backend:**
  - `BACKEND_URL`: nginx يعمل **reverse proxy** على `/api/` → المتصفح بيكلّم نفس الـ origin → **مفيش CORS**. (الأفضل.)
  - `API_BASE_URL`: المتصفح بيكلّم الـ Backend مباشرة → لازم CORS.
- `HEALTHCHECK` على `/healthz`. `.gitattributes` بيجبر LF للـ `.sh` (لأن CRLF بيكسره جوه Linux).
- الأوامر: `docker compose up -d` / `docker compose up -d --build` بعد تعديل الكود.

---

## 9) أخطاء واجهناها وإزاي اتحلّت (مفيدة في المناقشة)

| المشكلة | السبب | الحل |
|---|---|---|
| التاريخ يظهر "1 2027 مارس" | نص عربي + أرقام لاتينية جوه عنصر `direction: ltr` | class `.date` بـ `unicode-bidi: plaintext` |
| "3 خطوات" تظهر "خطوات 3" | نفس السبب في كارت الإحصائية | `unicode-bidi: plaintext` |
| `API_BASE_URL` فاضية في Docker | `sed` في busybox مع سطر بدون newline | `printf '%s\n'` |
| عدّاد "طلبات مقدّمة" يظهر "—" | الطلبات كانت بتتحمل عند فتح التاب بس | تحميل مسبق بعد الدخول (`prefetchApplications`) |

---

## 10) أسئلة متوقعة من اللجنة

**ليه من غير React؟** الوثيقة طلبت stack بسيط بدون build، والمشروع 10 شاشات مش محتاج تعقيد framework. نظّمنا الكود بـ modules ومكونات صغيرة عشان الصيانة.

**إزاي الواجهة اتبنت قبل الـ Backend؟** Mock Backend بيطبّق نفس العقد، وبنقلب `USE_MOCK` للحقيقي. العقد موثّق في `API_CONTRACT.md`.

**إزاي بتحمي من XSS؟** كل قيمة بتتعمل لها escape تلقائيًا في الـ template. و`raw()` بس لـ HTML إحنا كتبناه.

**الـ JWT في localStorage آمن؟** مش الأفضل (معرّض لو فيه XSS)؛ ده قرار الوثيقة. خففنا المخاطر بالـ escaping وبـ headers، والبديل cookie httpOnly.

**مين بيحسب نسبة التوافق؟** الـ AI engine في الـ Backend (30 للـ GPA + 70 للتشابه الدلالي). الواجهة بتعرض بس، والأرقام اللي في الـ mock تجريبية.

**إزاي بتدعم العربي والإنجليزي؟** `dir`/`lang` على `<html>` + Logical Properties في الـ CSS + قواميس ترجمة + فاحص مفاتيح.

**لو عايزين نضيف شاشة؟** ننسخ صفحة موجودة، نكتب `js/pages/x.js` يبدأ بـ `initPage()`، ونضيفها لـ `Dockerfile` (`docs/ARCHITECTURE.md`).

**إيه اللي لسه ناقص؟** اختبارات آلية (Playwright)، مقارنة بكسل بكسل مع الـ Figma (الملف view-only)، تصميم موبايل رسمي، وربط حقيقي بالـ Backend.

---

## 11) أوامر مفيدة

```powershell
docker compose up -d                 # تشغيل  → http://localhost:8080
docker compose up -d --build         # بعد تعديل الكود
docker compose logs -f               # اللوج
docker compose down                  # إيقاف
docker run --rm -v "${PWD}:/app" -w /app node:22-alpine node tools/check-i18n.mjs   # فحص الترجمة
```
لمسح البيانات الوهمية: DevTools ← Application ← Local Storage ← احذف `ssp.mockDb`.
