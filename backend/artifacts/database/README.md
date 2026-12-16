# قاعدة بيانات منصة المنح

هذه الملفات مبنية من مخططات المنصة وملفات SQLAlchemy الفعلية في `backend/app/models.py`.

## الملفات

- `smart_scholarships_schema.sqlite3`: قاعدة SQLite فارغة تحتوي على بنية الجداول والعلاقات فقط؛ لا تحتوي على حسابات أو بيانات مستخدمين.
- `schema.sql`: أوامر SQL لإنشاء نفس البنية.
- `screenshots/erd.png`: لقطة شاملة للجداول ومفاتيح العلاقات.
- `screenshots/table-*.png`: لقطة مستقلة لتعريف كل جدول وأعمدته وأنواع البيانات والمفاتيح.

روابط الصور:

| المحتوى | الصورة |
|---|---|
| مخطط الجداول والعلاقات | [erd.png](screenshots/erd.png) |
| حسابات المستخدمين | [table-users.png](screenshots/table-users.png) |
| الملفات الأكاديمية | [table-student_profiles.png](screenshots/table-student_profiles.png) |
| الجهات المانحة | [table-providers.png](screenshots/table-providers.png) |
| المنح الدراسية | [table-scholarships.png](screenshots/table-scholarships.png) |
| طلبات التقديم | [table-applications.png](screenshots/table-applications.png) |
| تاريخ تغيّر الحالات | [table-application_status_history.png](screenshots/table-application_status_history.png) |
| المنح المحفوظة | [table-saved_scholarships.png](screenshots/table-saved_scholarships.png) |

## الجداول

1. `users`: حسابات الطلاب والجهات والمشرفين.
2. `student_profiles`: المؤهل والتخصص والمعدل وبيانات السيرة الذاتية.
3. `providers`: بيانات الجهة المانحة وحالة توثيقها.
4. `scholarships`: تفاصيل المنحة وشروطها والجهة المالكة.
5. `applications`: طلب الطالب على المنحة ودرجة التوافق والحالة الحالية.
6. `application_status_history`: سجل كل تغيير للحالة، مع المستخدم الذي أجراه ووقته.
7. `saved_scholarships`: جدول ربط المنح المحفوظة بحساب الطالب.

## فتح قاعدة العرض

افتح `smart_scholarships_schema.sqlite3` باستخدام **DB Browser for SQLite** أو أي متصفح SQLite. ستجد الجداول السبعة تحت قائمة الجداول. هذه نسخة عرض مستقلة؛ قاعدة التشغيل الفعلية في Docker محفوظة في volume باسم `scholarship-data` ولا تستبدلها بهذا الملف.

لإعادة رسم صور الجداول بعد أي تحديث للـschema، ثبّت Pillow في بيئة Python ثم نفّذ:

```powershell
python backend/tools/render_database_screenshots.py backend/artifacts/database/smart_scholarships_schema.sqlite3
```

يجب تحديث ملف العرض وصوره من تعريفات `models.py` عند تغيير الجداول. التطبيق ينشئ الجداول الجديدة عند التشغيل، ويسجل لقطة أولية لحالة الطلبات الموجودة التي لا تملك سجلًا تاريخيًا بعد.
