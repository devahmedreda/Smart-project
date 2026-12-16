# منصة المنح الدراسية الذكية

منصة تربط الطلاب بالمنح الدولية. تضم واجهة للطلاب والجهات المانحة والمشرف، وواجهة API، وقاعدة بيانات تحفظ الحسابات والملفات والمنح وطلبات التقديم.

## أين أجد الشروحات؟

- [دليل الشروحات حسب مسارات التنفيذ](smart-scholarships-frontend/docs/شرح-المسارات/README.md): ملفات عربية منفصلة تشرح كل مسار ودوره والملفات التي تنفذه.
- [رسومات النظام](smart-scholarships-frontend/docs/شرح-المسارات/رسومات-النظام.md): المخطط السياقي وتدفق البيانات وحالات الاستخدام وERD ومسار التقديم.
- [ملف الرسومات PDF](smart-scholarships-frontend/output/pdf/smart-scholarships-diagrams-ar.pdf).
- [شرح المشروع الكامل](smart-scholarships-frontend/docs/شرح-المشروع.md).
- [شرح قاعدة البيانات ولقطات الجداول](smart-scholarships-frontend/docs/شرح-المسارات/09-قاعدة-البيانات.md).

توجد صورة منفصلة لمخطط ERD ولكل جدول داخل [مجلد لقطات قاعدة البيانات](backend/artifacts/database/screenshots/).

## أجزاء المشروع

| الجزء | المسار | دوره |
|---|---|---|
| Frontend | smart-scholarships-frontend/ | صفحات الموقع والتصميم والتفاعل مع المستخدم |
| Backend | backend/ | API والتحقق والصلاحيات وقواعد العمل |
| Database | backend/app/models.py وbackend/artifacts/database/ | الجداول والعلاقات ولقطات المخطط |

## التشغيل المحلي

ثبّت Docker Desktop، ثم نفّذ الأوامر من مجلد الواجهة:

```powershell
Copy-Item .env.example .env
docker compose up --build -d
```

- الموقع: http://localhost:8080
- توثيق API: http://localhost:8000/docs
- فحص حالة Backend: http://localhost:8000/healthz

لإعدادات التشغيل والحسابات التجريبية، راجع [README الواجهة](smart-scholarships-frontend/README.md) و[دليل Docker](smart-scholarships-frontend/docs/DOCKER.md).
