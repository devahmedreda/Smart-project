# Track 9: Database

## لماذا أُضيف هذا المسار؟

تحتاج حسابات المستخدمين والملفات والمنح والطلبات إلى تخزين دائم مع علاقات تمنع التكرار وتوضح الملكية. عُرّفت الجداول في SQLAlchemy، ثم أُنتجت نسخة SQLite للعرض وملفات صور تساعد على شرح التصميم.

## الجداول والعلاقات

تحتوي قاعدة البيانات على سبعة جداول:

| الجدول | دوره |
|---|---|
| users | حسابات الطالب والجهة والمشرف وكلمة المرور المشفرة |
| student_profiles | البيانات الأكاديمية ومهارات ونص السيرة وبيانات ملفها الخاص |
| providers | بيانات المؤسسة وحالة التوثيق |
| scholarships | شروط المنحة والجهة المالكة والموعد وحالة المراجعة |
| applications | طلب الطالب ودرجة التوافق والحالة الحالية |
| application_status_history | سجل انتقالات حالة الطلب والفاعل والوقت |
| saved_scholarships | جدول ربط المنح التي حفظها الطالب |

Backend routes and services apply these rules through SQLAlchemy models. The relationships are shown in [System Diagrams](system-diagrams.md) and the ERD image below.

![Current database relationships](../database/screenshots/erd.png)

## صور تعريف الجداول

كل صورة تعرض أعمدة الجدول وأنواعها ومفاتيحه:

### حسابات المستخدمين

![users table](../database/screenshots/table-users.png)

### الملفات الأكاديمية

![student_profiles table](../database/screenshots/table-student_profiles.png)

### الجهات المانحة

![providers table](../database/screenshots/table-providers.png)

### المنح الدراسية

![scholarships table](../database/screenshots/table-scholarships.png)

### طلبات التقديم

![applications table](../database/screenshots/table-applications.png)

### سجل تغيّر الحالات

![application_status_history table](../database/screenshots/table-application_status_history.png)

### المنح المحفوظة

![saved_scholarships table](../database/screenshots/table-saved_scholarships.png)

## ملفات قاعدة البيانات

- backend/app/models.py: تعريف الجداول والقيود والفهارس.
- docs/database/schema.sql: أوامر إنشاء الجداول.
- docs/database/smart_scholarships_schema.sqlite3: قاعدة عرض فارغة تحتوي على البنية فقط.
- docs/database/screenshots/: الصور السابقة.
- docs/tools/render_database_screenshots.py: أداة إعادة توليد صور الجداول وERD.
- backend/app/database.py: إعداد محرك SQLAlchemy والجلسات.

قاعدة التشغيل في Docker تحفظ في volume اسمه scholarship-data. ملف SQLite المرفق هنا للشرح والعرض، ولا يستبدل قاعدة التشغيل. عند بدء Backend تُنشأ الجداول المفقودة، ويضيف التطبيق سجلًا أوليًا لتاريخ حالات الطلبات القديمة التي لا تملك تاريخًا.

## قيود تمنع أخطاء البيانات

- البريد الإلكتروني فريد لكل حساب.
- لا يمكن للطالب التقديم على المنحة نفسها مرتين.
- تحفظ المنحة درجة التوافق ضمن المجال 0 إلى 100، والمعدل ضمن المجال المحدد.
- المفاتيح الخارجية تربط الملف والجهة والمنحة والطلب بالسجلات المرتبطة.
- كل انتقال فعلي لحالة طلب يضيف صفًا إلى history بدل محو الحالة السابقة.
