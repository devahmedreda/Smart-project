# تشغيل المنصة بـ Docker

ملف `docker-compose.yml` يشغّل الواجهة، وFastAPI، وقاعدة SQLite دائمة في شبكة واحدة.

## التشغيل المحلي

من PowerShell داخل مجلد `smart-scholarships-frontend`:

```powershell
Copy-Item .env.example .env
docker compose up --build -d
```

- الواجهة: `http://localhost:8080`
- توثيق الـ API التفاعلي: `http://localhost:8000/docs`
- فحص صحة الـ Backend: `http://localhost:8000/healthz`
- إيقاف الحاويات: `docker compose down`
- إعادة البناء بعد تعديل الكود: `docker compose up --build -d`

أول تشغيل ينشئ الجداول ويضيف حسابات وبيانات تجريبية إذا كانت قاعدة البيانات فارغة. قاعدة البيانات وملفات السيرة تحفظ في volume اسمه `scholarship-data` حتى بعد إيقاف الحاويات.

## إعدادات `.env`

انسخ `.env.example` إلى `.env` بجانب ملف Compose. أهم القيم:

| المتغير | الافتراضي المحلي | وظيفته |
|---|---|---|
| `FRONTEND_PORT` | `8080` | منفذ الواجهة على الجهاز |
| `BACKEND_PORT` | `8000` | منفذ الـ API والتوثيق |
| `USE_MOCK` | `false` | `true` لاستخدام البيانات الوهمية بالمتصفح؛ `false` للاتصال بالـ API |
| `BACKEND_URL` | `http://backend:8000` | عنوان خدمة الـ API داخل شبكة Docker؛ nginx يمرر `/api/` لها |
| `DATABASE_URL` | `sqlite:////data/scholarships.db` | رابط SQLAlchemy لقاعدة البيانات |
| `SECRET_KEY` | قيمة تطوير محلية | مفتاح توقيع JWT؛ غيّره قبل أي نشر |
| `APP_ENV` | `development` | عند `production` يرفض التطبيق المفتاح الافتراضي والـ seed التجريبي |
| `SEED_DEMO_DATA` | `true` محليًا | إنشاء الحسابات والبيانات التجريبية مرة واحدة |
| `UPLOAD_DIR` | `/data/uploads` | مكان حفظ ملفات PDF بأسماء عشوائية |
| `CORS_ORIGINS` | منافذ التطوير المحلية | عناوين الواجهة المسموح لها بالاتصال المباشر |

للديمو المحلي استخدم القيم الموجودة في `.env.example`. قبل النشر، ضع مفتاحًا عشوائيًا طويلًا، واجعل `APP_ENV=production` و`SEED_DEMO_DATA=false`، ولا تستخدم حسابات الديمو. لا تضع ملف `.env` في Git.

لإنشاء أول مشرف في قاعدة إنتاج فارغة، شغّل الأمر من مجلد المشروع بعد تشغيل الـAPI: `docker compose exec backend python -m app.bootstrap_admin --email admin@your-domain.example --name "Platform Administrator"`؛ سيطلب كلمة المرور داخل الطرفية.

## استخدام الـ mock

غيّر `USE_MOCK=true` و`DEMO_LOGIN=true` في `.env` ثم أعد تشغيل الواجهة:

```powershell
docker compose up -d
```

الـ mock يحفظ بياناته في `localStorage` بالمتصفح، بينما قاعدة البيانات الحقيقية تحفظها في volume. يمكن مسح بيانات العرض الوهمي من المتصفح بحذف `ssp.mockDb`.

## قاعدة SQL Server

الـ Backend يستخدم SQLAlchemy، لذلك يمكن تغيير `DATABASE_URL` إلى رابط SQL Server مثل:

```text
mssql+pyodbc://sa:YOUR_PASSWORD@sql-server:1433/scholarships?driver=ODBC+Driver+18+for+SQL+Server&TrustServerCertificate=yes
```

يحتاج خادم التشغيل إلى Microsoft ODBC Driver 18 وأن يكون اسم المضيف ظاهرًا للـBackend. صورة الـBackend تحتوي `pyodbc` ومكتبات unixODBC لكنها لا تثبت تعريف Microsoft؛ أضف التعريف إلى صورة backend مخصصة قبل تحويل Compose إلى SQL Server. مع Python محلي، ثبّت التعريف على Windows أولًا. SQLite هي قاعدة التشغيل الافتراضية، ولا تحتاج خدمة DB منفصلة.

## ملفات التشغيل

| الملف | الوظيفة |
|---|---|
| `Dockerfile` | يبني صورة nginx للواجهة ويحقن إعدادات runtime |
| `docker/nginx.conf` | يقدم الصفحات، ويضيف headers، ويضم إعداد الـ proxy |
| `docker/40-generate-env-js.sh` | يكتب `js/env.js` وملف proxy عند بدء حاوية الواجهة |
| `../backend/Dockerfile` | يبني FastAPI وPython dependencies |
| `docker-compose.yml` | يربط الواجهة والـ API والبيانات الدائمة |
