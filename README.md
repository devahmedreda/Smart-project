# منصة المنح الدراسية الذكية

منصة تربط الطلاب بالمنح الدولية. تضم واجهة للطلاب والجهات المانحة والمشرف، وواجهة API، وقاعدة بيانات تحفظ الحسابات والملفات والمنح وطلبات التقديم.

## أين أجد الشروحات؟

- [فهرس الوثائق والشرح](docs/frontend/README.md).
- [Project Guide](docs/project-guide/README.md): ملفات منفصلة تشرح كل مسار.
- [System Diagrams](docs/project-guide/system-diagrams.md): السياق وتدفق البيانات وحالات الاستخدام وERD ومسار التقديم.
- [ملف الرسومات PDF](docs/diagrams/smart-scholarships-diagrams-ar.pdf).
- [شرح المشروع الكامل](docs/frontend/شرح-المشروع.md).
- [Database explanation and table screenshots](docs/project-guide/09-database.md).

توجد صورة منفصلة لمخطط ERD ولكل جدول داخل [مجلد لقطات قاعدة البيانات](docs/database/screenshots/).

## أجزاء المشروع

| الجزء | المسار | دوره |
|---|---|---|
| Frontend | smart-scholarships-frontend/ | صفحات الموقع والتصميم والتفاعل مع المستخدم |
| Backend | backend/ | API والتحقق والصلاحيات وقواعد العمل |
| Database | backend/app/models.py وdocs/database/ | الجداول والعلاقات ولقطات المخطط |

## التشغيل المحلي

ثبّت Docker Desktop، ثم نفّذ الأوامر من مجلد الواجهة:

```powershell
Copy-Item .env.example .env
docker compose up --build -d
```

- الموقع: http://localhost:8080
- توثيق API: http://localhost:8000/docs
- فحص حالة Backend: http://localhost:8000/healthz

لإعدادات التشغيل والحسابات التجريبية، راجع [README الواجهة](smart-scholarships-frontend/README.md) و[دليل Docker](docs/frontend/DOCKER.md).
