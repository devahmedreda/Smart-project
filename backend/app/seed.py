from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from .models import Application, ApplicationStatusHistory, Provider, Scholarship, StudentProfile, User
from .security import hash_password


def _date(value: str) -> datetime:
    return datetime.fromisoformat(value.replace("Z", "+00:00")).astimezone(timezone.utc)


def seed_demo_data(db: Session) -> None:
    """Add the screen-ready demo records once, without overwriting real data."""
    if db.scalar(select(User.id).limit(1)) is not None:
        return

    people = [
        ("مدير النظام", "admin@smart.test", "Admin@1234", "Admin"),
        ("أحمد علي محمد", "ahmed@student.test", "Student@1234", "Student"),
        ("سارة محمود حسن", "sara@student.test", "Student@1234", "Student"),
        ("عمر خالد إبراهيم", "omar@student.test", "Student@1234", "Student"),
        ("مريم أحمد طارق", "mariam@student.test", "Student@1234", "Student"),
        ("يوسف حسن علي", "youssef@student.test", "Student@1234", "Student"),
        ("مؤسسة تشيفنينج", "chevening@provider.test", "Provider@1234", "Provider"),
        ("الهيئة الألمانية DAAD", "daad@provider.test", "Provider@1234", "Provider"),
        ("برنامج إيراسموس+", "erasmus@provider.test", "Provider@1234", "Provider"),
        ("جامعة تورنتو", "toronto@provider.test", "Provider@1234", "Provider"),
        ("برنامج فولبرايت", "fulbright@provider.test", "Provider@1234", "Provider"),
        ("مؤسسة المستقبل للتعليم", "pending@provider.test", "Provider@1234", "Provider"),
        ("وكالة الشرق للمنح", "orient@provider.test", "Provider@1234", "Provider"),
    ]
    users: dict[str, User] = {}
    for full_name, email, password, role in people:
        user = User(full_name=full_name, email=email, password_hash=hash_password(password), role=role)
        db.add(user)
        users[email] = user
    db.flush()

    provider_specs = [
        ("chevening@provider.test", "مؤسسة تشيفنينج", "UK", "https://www.chevening.org", True),
        ("daad@provider.test", "الهيئة الألمانية للتبادل الأكاديمي DAAD", "DE", "https://www.daad.de", True),
        ("erasmus@provider.test", "برنامج إيراسموس+", "EU", "https://erasmus-plus.ec.europa.eu", True),
        ("toronto@provider.test", "جامعة تورنتو", "CA", "https://www.utoronto.ca", True),
        ("fulbright@provider.test", "برنامج فولبرايت", "US", "https://fulbrightprogram.org", True),
        ("pending@provider.test", "مؤسسة المستقبل للتعليم", "TR", "https://future-edu.example.org", False),
        ("orient@provider.test", "وكالة الشرق للمنح", "JP", "https://orient-grants.example.org", False),
    ]
    providers: dict[str, Provider] = {}
    for email, organization, country, website, verified in provider_specs:
        provider = Provider(
            user_id=users[email].id,
            organization_name=organization,
            country=country,
            official_website=website,
            is_verified=verified,
        )
        db.add(provider)
        providers[email] = provider
    db.flush()

    profile_specs = [
        ("ahmed@student.test", "Master", "ComputerScience", 3.6, 7.0,
         ["Python", "Machine Learning", "SQL", "FastAPI", "Data Analysis"],
         "Ahmed Ali Mohamed — B.Sc. Computer Science, GPA 3.6/4.0. Skills: Python, FastAPI, SQL, Machine Learning, Data Analysis, Leadership. Experience: backend developer. IELTS 7.0.", "CV_Ahmed_Ali.pdf"),
        ("sara@student.test", "Master", "BusinessAdministration", 3.8, 7.5,
         ["Leadership", "Management", "Data Analysis"], "Business Administration; leadership, management, public policy, and data analysis.", "Sara_CV.pdf"),
        ("omar@student.test", "Master", "Engineering", 3.4, 6.5,
         ["AutoCAD", "Project Management"], "Civil engineering; project management and AutoCAD.", "Omar_CV.pdf"),
        ("mariam@student.test", "Master", "ComputerScience", 3.2, 6.5,
         ["Java", "SQL", "Leadership"], "Computer Science; Java, SQL, leadership, and community service.", "Mariam_CV.pdf"),
        ("youssef@student.test", "Bachelor", "Engineering", None, None, [], "", None),
    ]
    profiles: dict[str, StudentProfile] = {}
    for email, degree, major, gpa, english, skills, cv_text, cv_name in profile_specs:
        profile = StudentProfile(
            user_id=users[email].id,
            degree_level=degree,
            major=major,
            gpa=gpa,
            english_score=english,
            skills=skills,
            extracted_cv_text=cv_text,
            cv_file_name=cv_name,
            cv_file_size=1200000 if cv_name else None,
            cv_uploaded_at=_date("2026-11-01T12:00:00Z") if cv_name else None,
        )
        db.add(profile)
        profiles[email] = profile

    scholarship_specs = [
        ("chevening@provider.test", "منحة تشيفنينج البريطانية للقيادات", "UK", "Master", "Any", 3.0, "Full", 100,
         "منحة المملكة المتحدة للقيادات المستقبلية، تشمل الرسوم والمعيشة والسفر.", "IELTS 6.5 على الأقل\nخبرة عملية أو تطوعية\nسيرة ذاتية وخطاب دافع", "2027-01-30T23:59:00Z", True, "Approved"),
        ("daad@provider.test", "منحة DAAD للذكاء الاصطناعي", "DE", "Master", "ArtificialIntelligence", 3.0, "Full", 100,
         "دراسة الذكاء الاصطناعي وعلوم البيانات في الجامعات الألمانية.", "معدل لا يقل عن 3.0\nIELTS 6.5\nخبرة Python وتعلم الآلة", "2027-02-15T23:59:00Z", True, "Approved"),
        ("erasmus@provider.test", "إيراسموس+ لعلوم البيانات", "EU", "Master", "DataScience", 3.0, "Full", 100,
         "ماجستير مشترك بين جامعات أوروبية في علوم البيانات.", "بكالوريوس تقني\nمعدل لا يقل عن 3.0\nخطاب دافع", "2027-03-15T23:59:00Z", True, "Approved"),
        ("toronto@provider.test", "منحة التميز في علوم الحاسب والبيانات", "CA", "Master", "ComputerScience", 3.3, "Partial", 75,
         "منحة تغطي 75% من الرسوم لبرنامج علوم الحاسب في جامعة تورنتو.", "معدل لا يقل عن 3.3\nIELTS 7.0\nمشروع برمجي أو بحثي", "2027-04-01T23:59:00Z", True, "Approved"),
        ("fulbright@provider.test", "منحة فولبرايت للدراسات العليا", "US", "Master", "Any", 3.2, "Full", 100,
         "منحة دراسات عليا في الولايات المتحدة مع برنامج للتبادل الثقافي.", "خبرة قيادية أو مجتمعية\nTOEFL أو IELTS\nثلاثة خطابات توصية", "2027-04-30T23:59:00Z", True, "Approved"),
        ("chevening@provider.test", "منحة العلوم والتكنولوجيا", "UK", "Master", "Engineering", 3.0, "Full", 100,
         "منحة لتخصصات العلوم والتكنولوجيا والهندسة.", "درجة جامعية في الهندسة أو العلوم\nIELTS 6.5", "2027-05-20T23:59:00Z", True, "Approved"),
        ("toronto@provider.test", "منحة الدكتوراه في هندسة البرمجيات", "CA", "PhD", "ComputerScience", 3.5, "Partial", 50,
         "منحة بحثية للدكتوراه مع فرصة للعمل كمساعد تدريس.", "درجة ماجستير\nمقترح بحثي\nخبرة برمجية", "2027-06-01T23:59:00Z", True, "Approved"),
        ("daad@provider.test", "منحة البكالوريوس في الهندسة بألمانيا", "DE", "Bachelor", "Engineering", 2.8, "Partial", 60,
         "منحة جزئية للبكالوريوس في الهندسة باللغة الإنجليزية.", "شهادة الثانوية العامة\nIELTS 6.0", "2027-07-01T23:59:00Z", True, "Approved"),
        ("erasmus@provider.test", "منحة القيادات الشابة لإدارة الأعمال", "EU", "Master", "BusinessAdministration", 3.0, "Full", 100,
         "برنامج جديد لإدارة الأعمال الدولية في انتظار مراجعة المشرف.", "خبرة قيادية\nIELTS 6.5", "2027-08-15T23:59:00Z", True, "Pending"),
        ("chevening@provider.test", "منحة القيادات النسائية السابقة", "UK", "Master", "PublicPolicy", 3.0, "Full", 100,
         "دورة سابقة مغلقة.", "معدل لا يقل عن 3.0", "2026-06-30T23:59:00Z", False, "Approved"),
    ]
    scholarships: list[Scholarship] = []
    for email, title, country, degree, major, min_gpa, funding, percentage, description, requirements, deadline, active, review in scholarship_specs:
        scholarship = Scholarship(
            provider_id=providers[email].id,
            title=title,
            country=country,
            target_degree=degree,
            required_major=major,
            min_gpa=min_gpa,
            funding_type=funding,
            funding_percentage=percentage,
            description=description,
            requirements_text=requirements,
            deadline=_date(deadline),
            is_active=active,
            review_status=review,
        )
        db.add(scholarship)
        scholarships.append(scholarship)
    db.flush()

    application_specs = [
        (0, "ahmed@student.test", 92.4, "Shortlisted"),
        (3, "ahmed@student.test", 81.2, "Pending"),
        (0, "sara@student.test", 89.1, "Pending"),
        (0, "omar@student.test", 63.5, "Pending"),
        (0, "mariam@student.test", 78.0, "Accepted"),
        (1, "mariam@student.test", 71.3, "Rejected"),
        (5, "omar@student.test", 84.6, "Pending"),
    ]
    applications = []
    for scholarship_index, email, score, status in application_specs:
        application = Application(
            scholarship_id=scholarships[scholarship_index].id,
            student_user_id=users[email].id,
            ai_match_score=score,
            statement_of_purpose="I am applying because this program supports my academic goals, strengthens my professional skills, and helps me contribute to my community.",
            status=status,
        )
        db.add(application)
        applications.append(application)
    db.flush()
    for application in applications:
        db.add(
            ApplicationStatusHistory(
                application_id=application.id,
                previous_status=None,
                new_status=application.status,
                changed_by_user_id=None,
                note="Initial demo status",
                changed_at=application.applied_at,
            )
        )
    db.commit()
