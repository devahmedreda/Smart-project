# Track 7: Docker and Deployment

## لماذا أُضيف هذا المسار؟

يجب أن تعمل الواجهة والـAPI مع إعدادات متسقة، وأن تبقى قاعدة البيانات والسير الذاتية محفوظة بعد إعادة تشغيل الحاويات. يوفّر Docker Compose بيئة تطوير محلية واحدة ويقلل خطوات الإعداد اليدوي.

## ماذا يشغّل؟

- حاوية Frontend مبنية على nginx لخدمة ملفات HTML وCSS وJavaScript.
- حاوية Backend لتشغيل FastAPI على المنفذ 8000.
- volume دائم باسم scholarship-data لحفظ قاعدة SQLite وملفات CV.
- nginx يمرر طلبات api إلى Backend من نفس النطاق.
- health check يتأكد أن خدمة Backend تستجيب قبل اعتبارها سليمة.

## بنية التشغيل

```mermaid
flowchart LR
  Browser[المتصفح :8080] --> Nginx[حاوية الواجهة وnginx]
  Nginx --> Static[HTML CSS JavaScript]
  Nginx -->|/api| API[حاوية FastAPI :8000]
  API --> Volume[(scholarship-data)]
  Volume --> DB[(SQLite)]
  Volume --> CV[ملفات CV الخاصة]
```

## التشغيل محليًا

من PowerShell داخل smart-scholarships-frontend:

```powershell
Copy-Item .env.example .env
docker compose up --build -d
```

- الواجهة: http://localhost:8080
- توثيق API: http://localhost:8000/docs
- فحص Backend: http://localhost:8000/healthz
- الحالة: docker compose ps
- الإيقاف: docker compose down

## إعدادات ينبغي فهمها

USE_MOCK يختار بين mock داخل المتصفح والـAPI الحقيقي. DATABASE_URL يحدد قاعدة البيانات، وSECRET_KEY يوقّع JWT، وSEED_DEMO_DATA يحدد إضافة حسابات العرض عند أول تشغيل، وUPLOAD_DIR يحدد مكان حفظ ملفات السيرة. إعدادات التطوير الافتراضية ليست إعدادات نشر إنتاج.

## أهم الملفات

- smart-scholarships-frontend/docker-compose.yml: ربط الخدمات والتخزين الدائم.
- smart-scholarships-frontend/Dockerfile وsmart-scholarships-frontend/docker/: خدمة الواجهة وإعدادات nginx.
- backend/Dockerfile: صورة Python وFastAPI.
- backend/app/config.py: قراءة إعدادات التشغيل.
- docs/frontend/DOCKER.md: تفاصيل المتغيرات والتشغيل.
