# المسار 2: الاتصال وBackend وتسجيل الدخول

## لماذا أُضيف هذا المسار؟

تحتاج صفحات المنصة إلى مصدر موحّد للبيانات بدل إرسال طلبات HTTP بطرق مختلفة. كما يجب التحقق من هوية الحساب ودوره على الخادم قبل عرض بيانات خاصة أو تنفيذ عملية.

## ماذا يفعل؟

- تجمع js/api.js طلبات الواجهة، وترسل بيانات JSON أو الملفات، وتوحّد أخطاء الشبكة والتحقق.
- يدعم وضع تجريبي داخل المتصفح ووضع الاتصال الحقيقي حسب الإعدادات.
- ينشئ FastAPI نقاط النهاية تحت api/v1 ويربط كل مجموعة بالـrouter المناسب.
- يتحقق من المدخلات باستخدام Pydantic، ثم ينفّذ منطق العملية ويحفظ النتائج عبر SQLAlchemy.
- يحوّل كلمة المرور إلى hash باستخدام bcrypt، ويصدر JWT موقّعًا بعد نجاح الدخول.
- يعيد الـBackend فحص التوكن والدور الحالي من قاعدة البيانات في الطلبات المحمية.

## مسار تسجيل الدخول

```mermaid
sequenceDiagram
  actor User as المستخدم
  participant Page as صفحة الدخول
  participant Client as js/api.js
  participant API as FastAPI
  participant DB as قاعدة البيانات
  User->>Page: البريد وكلمة المرور
  Page->>Client: طلب تسجيل الدخول
  Client->>API: POST /api/v1/auth/login
  API->>DB: البحث عن الحساب
  DB-->>API: الحساب وhash كلمة المرور
  API->>API: مقارنة كلمة المرور وإصدار JWT
  API-->>Client: التوكن وبيانات الحساب
  Client-->>Page: حفظ الجلسة والانتقال للوحة الدور
```

## أهم الملفات

- الواجهة: js/api.js وjs/auth.js وjs/config.js وjs/mocks/.
- تشغيل الـAPI وتجميع المسارات: backend/app/main.py.
- التحقق والصلاحيات: backend/app/security.py وbackend/app/schemas.py.
- الدخول: backend/app/routers/auth.py.
- أخطاء موحّدة وإعدادات وقاعدة البيانات: backend/app/errors.py وbackend/app/config.py وbackend/app/database.py.

## حدود مهمة

الـJWT يثبت هوية الجلسة، لكن الخادم يعيد تحميل الحساب ويتأكد من دوره من قاعدة البيانات. إخفاء رابط أو زر في الواجهة لا يمنح صلاحية. عقد المسارات والحقول موثق في [API_CONTRACT.md](../API_CONTRACT.md).
