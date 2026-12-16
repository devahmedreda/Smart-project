# System Diagrams

## الرسومات الأصلية

The [Arabic diagram PDF](../diagrams/smart-scholarships-diagrams-ar.pdf) contains five conceptual diagrams: context, data flow, use cases, entity relationships, and the application flow. They explain the system and user roles.

The ERD and table screenshots in the [Database explanation](09-database.md) match the current SQLAlchemy models.

## 1. المخطط السياقي

يعرض الأطراف التي تتعامل مع المنصة والحد الفاصل بينها وبين الخدمات الداخلية.

```mermaid
flowchart LR
  Student[الطالب] <-->|ملف وسيرة وبحث وطلبات ونتائج| System[منصة المنح الذكية]
  Provider[الجهة المانحة] <-->|بيانات الجهة والمنح والمتقدمون والقرارات| System
  Admin[المشرف] <-->|توثيق ومراجعة وتقارير| System
  System <--> DB[(قاعدة البيانات)]
  System <--> Files[(ملفات السيرة الخاصة)]
```

## 2. تدفق البيانات

يوضح أين تمر بيانات الحساب والملف والمنحة والطلب داخل النسخة المنفذة.

```mermaid
flowchart LR
  Student[الطالب] --> P1[تسجيل الدخول وإدارة الملف]
  Provider[الجهة المانحة] --> P2[إدارة المنحة]
  Admin[المشرف] --> P3[توثيق ومراجعة]
  P1 <--> D1[(المستخدمون والملفات)]
  P1 --> P4[البحث والتوصية والتقديم]
  P2 <--> D2[(الجهات والمنح)]
  P3 <--> D2
  P4 <--> D1
  P4 <--> D2
  P4 <--> D3[(الطلبات وتاريخ الحالة)]
  P1 <--> CV[(ملفات PDF الخاصة)]
  P4 --> Student
  P2 --> Provider
  P3 --> Admin
```

## 3. حالات الاستخدام

```mermaid
flowchart LR
  Student[الطالب] --- S1[إنشاء حساب وتحديث الملف]
  Student --- S2[رفع السيرة والبحث عن منحة]
  Student --- S3[حفظ منحة والتقديم ومتابعة الطلب]
  Provider[الجهة المانحة] --- P1[إدارة المنح]
  Provider --- P2[عرض المتقدمين وتحديث الحالات]
  Admin[المشرف] --- A1[توثيق الجهات]
  Admin --- A2[مراجعة المنح وعرض التقارير]
  S1 --> Platform((منصة المنح))
  S2 --> Platform
  S3 --> Platform
  P1 --> Platform
  P2 --> Platform
  A1 --> Platform
  A2 --> Platform
```

## 4. ERD الفعلي

```mermaid
erDiagram
  USERS ||--o| STUDENT_PROFILES : ملف
  USERS ||--o| PROVIDERS : يمثل
  PROVIDERS ||--o{ SCHOLARSHIPS : ينشر
  USERS ||--o{ APPLICATIONS : يقدم
  SCHOLARSHIPS ||--o{ APPLICATIONS : تستقبل
  APPLICATIONS ||--o{ APPLICATION_STATUS_HISTORY : تاريخ
  USERS o|--o{ APPLICATION_STATUS_HISTORY : يغير
  USERS ||--o{ SAVED_SCHOLARSHIPS : يحفظ
  SCHOLARSHIPS ||--o{ SAVED_SCHOLARSHIPS : تحفظ
```

See the [database ERD image](../database/screenshots/erd.png) for the table columns and keys.

## 5. مخطط سير التقديم

```mermaid
flowchart TD
  A[الطالب يفتح تفاصيل المنحة] --> B{مسجل الدخول؟}
  B -- لا --> C[تسجيل الدخول]
  C --> D{الملف والسيرة جاهزان؟}
  B -- نعم --> D
  D -- لا --> E[استكمال الملف]
  E --> D
  D -- نعم --> F{المنحة معتمدة وموعدها مفتوح؟}
  F -- لا --> G[إيقاف التقديم وبيان السبب]
  F -- نعم --> H{تقدم الطالب من قبل؟}
  H -- نعم --> I[عرض حالة الطلب]
  H -- لا --> J[حساب درجة التوافق]
  J --> K[حفظ طلب Pending]
  K --> L[إضافة سجل تاريخ الحالة]
```

تُطبّق التحققات نفسها على الخادم حتى لو تجاوز المستخدم تحقق الواجهة.
