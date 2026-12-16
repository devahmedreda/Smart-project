/**
 * Seed data for MOCK MODE only (CONFIG.USE_MOCK = true).
 * Shapes follow docs/frontend/API_CONTRACT.md. Fields marked "mock-only" never come from the real API.
 *
 * Demo accounts (mock only — passwords are stored in plain text HERE ONLY because this is fake data;
 * the real backend stores Bcrypt hashes):
 *   Student : ahmed@student.test      / Student@1234
 *   Provider: chevening@provider.test / Provider@1234   (verified)
 *   Provider: pending@provider.test   / Provider@1234   (NOT verified → shows the banner)
 *   Admin   : admin@smart.test        / Admin@1234
 */

export const SEED_VERSION = 3;

export function createSeed() {
  const users = [
    { id: 1, full_name: "مدير النظام", email: "admin@smart.test", password: "Admin@1234", role: "Admin", created_at: "2026-08-01T09:00:00Z" },
    { id: 2, full_name: "أحمد علي محمد", email: "ahmed@student.test", password: "Student@1234", role: "Student", created_at: "2026-09-10T10:00:00Z" },
    { id: 3, full_name: "سارة محمود حسن", email: "sara@student.test", password: "Student@1234", role: "Student", created_at: "2026-09-12T10:00:00Z" },
    { id: 4, full_name: "عمر خالد إبراهيم", email: "omar@student.test", password: "Student@1234", role: "Student", created_at: "2026-09-20T10:00:00Z" },
    { id: 5, full_name: "مريم أحمد طارق", email: "mariam@student.test", password: "Student@1234", role: "Student", created_at: "2026-10-02T10:00:00Z" },
    { id: 6, full_name: "يوسف حسن علي", email: "youssef@student.test", password: "Student@1234", role: "Student", created_at: "2026-10-15T10:00:00Z" },
    { id: 7, full_name: "مؤسسة تشيفنينج", email: "chevening@provider.test", password: "Provider@1234", role: "Provider", created_at: "2026-08-05T10:00:00Z" },
    { id: 8, full_name: "الهيئة الألمانية DAAD", email: "daad@provider.test", password: "Provider@1234", role: "Provider", created_at: "2026-08-06T10:00:00Z" },
    { id: 9, full_name: "برنامج إيراسموس+", email: "erasmus@provider.test", password: "Provider@1234", role: "Provider", created_at: "2026-08-07T10:00:00Z" },
    { id: 10, full_name: "جامعة تورنتو", email: "toronto@provider.test", password: "Provider@1234", role: "Provider", created_at: "2026-08-08T10:00:00Z" },
    { id: 11, full_name: "برنامج فولبرايت", email: "fulbright@provider.test", password: "Provider@1234", role: "Provider", created_at: "2026-08-09T10:00:00Z" },
    { id: 12, full_name: "مؤسسة المستقبل للتعليم", email: "pending@provider.test", password: "Provider@1234", role: "Provider", created_at: "2026-11-20T10:00:00Z" },
    { id: 13, full_name: "وكالة الشرق للمنح", email: "orient@provider.test", password: "Provider@1234", role: "Provider", created_at: "2026-11-25T10:00:00Z" },
  ];

  const providers = [
    { id: 1, user_id: 7, organization_name: "مؤسسة تشيفنينج", country: "UK", official_website: "https://www.chevening.org", is_verified: true },
    { id: 2, user_id: 8, organization_name: "الهيئة الألمانية للتبادل الأكاديمي DAAD", country: "DE", official_website: "https://www.daad.de", is_verified: true },
    { id: 3, user_id: 9, organization_name: "برنامج إيراسموس+", country: "EU", official_website: "https://erasmus-plus.ec.europa.eu", is_verified: true },
    { id: 4, user_id: 10, organization_name: "جامعة تورنتو", country: "CA", official_website: "https://www.utoronto.ca", is_verified: true },
    { id: 5, user_id: 11, organization_name: "برنامج فولبرايت", country: "US", official_website: "https://fulbrightprogram.org", is_verified: true },
    { id: 6, user_id: 12, organization_name: "مؤسسة المستقبل للتعليم", country: "TR", official_website: "https://future-edu.example.org", is_verified: false },
    { id: 7, user_id: 13, organization_name: "وكالة الشرق للمنح", country: "JP", official_website: "https://orient-grants.example.org", is_verified: false },
  ];

  const studentProfiles = [
    {
      user_id: 2, degree_level: "Master", major: "ComputerScience", gpa: 3.6, english_score: 7.0,
      skills: ["Python", "Machine Learning", "SQL", "FastAPI", "Data Analysis"],
      extracted_cv_text: "Ahmed Ali Mohamed — B.Sc. Computer Science, GPA 3.6/4.0. Skills: Python, FastAPI, SQL, Machine Learning, Data Analysis, Leadership in student activities. Experience: 2 years backend developer. English: IELTS 7.0.",
      cv_file_name: "CV_Ahmed_Ali.pdf", cv_file_size: 2411724, cv_uploaded_at: "2026-11-01T12:00:00Z",
    },
    {
      user_id: 3, degree_level: "Master", major: "BusinessAdministration", gpa: 3.8, english_score: 7.5,
      skills: ["Leadership", "Management", "Data Analysis"],
      extracted_cv_text: "Sara Mahmoud — Business Administration, leadership, management, public policy volunteer, data analysis.",
      cv_file_name: "Sara_CV.pdf", cv_file_size: 1200000, cv_uploaded_at: "2026-10-01T12:00:00Z",
    },
    {
      user_id: 4, degree_level: "Master", major: "Engineering", gpa: 3.4, english_score: 6.5,
      skills: ["AutoCAD", "Project Management"],
      extracted_cv_text: "Omar Khaled — Civil Engineering, project management, AutoCAD.",
      cv_file_name: "Omar_CV.pdf", cv_file_size: 900000, cv_uploaded_at: "2026-10-05T12:00:00Z",
    },
    {
      user_id: 5, degree_level: "Master", major: "ComputerScience", gpa: 3.2, english_score: 6.5,
      skills: ["Java", "SQL", "Leadership"],
      extracted_cv_text: "Mariam Ahmed — Computer Science, Java, SQL, leadership, community service.",
      cv_file_name: "Mariam_CV.pdf", cv_file_size: 800000, cv_uploaded_at: "2026-10-20T12:00:00Z",
    },
    {
      user_id: 6, degree_level: "Bachelor", major: "Engineering", gpa: null, english_score: null,
      skills: [], extracted_cv_text: "", cv_file_name: null, cv_file_size: null, cv_uploaded_at: null,
    },
  ];

  // `keywords` is mock-only: it simulates the backend's profile-to-scholarship comparison.
  const scholarships = [
    {
      id: 1, provider_id: 1, title: "منحة تشيفنينج البريطانية للقيادات", country: "UK", target_degree: "Master", required_major: "Any",
      min_gpa: 3.0, funding_type: "Full", funding_percentage: 100,
      description: "منحة تشيفنينج هي برنامج المنح العالمي لحكومة المملكة المتحدة، وتمنح قادة المستقبل فرصة دراسة الماجستير لمدة عام كامل في أي جامعة بريطانية، مع تغطية الرسوم الدراسية وتكاليف المعيشة وتذاكر السفر.",
      requirements_text: "معدل تراكمي لا يقل عن 3.0 من 4.0\nإجادة اللغة الإنجليزية بدرجة IELTS 6.5 على الأقل\nخبرة عملية أو تطوعية لا تقل عن سنتين\nسيرة ذاتية محدثة بصيغة PDF + خطاب دافع (Statement of Purpose)",
      deadline: "2027-01-30T23:59:00Z", is_active: true, review_status: "Approved", created_at: "2026-09-01T10:00:00Z",
      keywords: ["leadership", "python", "data analysis", "management", "policy"],
    },
    {
      id: 2, provider_id: 2, title: "منحة DAAD للماجستير في الذكاء الاصطناعي", country: "DE", target_degree: "Master", required_major: "ArtificialIntelligence",
      min_gpa: 3.0, funding_type: "Full", funding_percentage: 100,
      description: "برنامج DAAD لدراسة الماجستير في الذكاء الاصطناعي وعلوم البيانات في الجامعات الألمانية، مع راتب شهري وتأمين صحي.",
      requirements_text: "بكالوريوس في علوم الحاسب أو مجال قريب\nمعدل لا يقل عن 3.0\nIELTS 6.5 أو ما يعادله\nخبرة في Python وتعلم الآلة",
      deadline: "2027-02-15T23:59:00Z", is_active: true, review_status: "Approved", created_at: "2026-09-05T10:00:00Z",
      keywords: ["python", "machine learning", "deep learning", "data analysis", "sql"],
    },
    {
      id: 3, provider_id: 3, title: "منحة إيراسموس+ للماجستير المشترك في علوم البيانات", country: "EU", target_degree: "Master", required_major: "DataScience",
      min_gpa: 3.0, funding_type: "Full", funding_percentage: 100,
      description: "ماجستير مشترك بين ثلاث جامعات أوروبية في علوم البيانات، يدرس الطالب كل فصل في دولة مختلفة.",
      requirements_text: "بكالوريوس في مجال تقني\nمعدل لا يقل عن 3.0\nIELTS 6.5\nخطاب دافع باللغة الإنجليزية",
      deadline: "2027-01-15T23:59:00Z", is_active: true, review_status: "Approved", created_at: "2026-09-10T10:00:00Z",
      keywords: ["data analysis", "python", "statistics", "sql", "machine learning"],
    },
    {
      id: 4, provider_id: 4, title: "منحة التميز في علوم الحاسب والبيانات", country: "CA", target_degree: "Master", required_major: "ComputerScience",
      min_gpa: 3.3, funding_type: "Partial", funding_percentage: 75,
      description: "منحة جزئية تغطي 75% من الرسوم الدراسية لبرنامج ماجستير علوم الحاسب في جامعة تورنتو.",
      requirements_text: "معدل لا يقل عن 3.3\nIELTS 7.0\nخطابا توصية أكاديمية\nمشروع برمجي أو بحثي سابق",
      deadline: "2027-03-01T23:59:00Z", is_active: true, review_status: "Approved", created_at: "2026-09-20T10:00:00Z",
      keywords: ["python", "algorithms", "research", "sql", "java"],
    },
    {
      id: 5, provider_id: 5, title: "منحة فولبرايت للدراسات العليا", country: "US", target_degree: "Master", required_major: "Any",
      min_gpa: 3.2, funding_type: "Full", funding_percentage: 100,
      description: "منحة فولبرايت لدراسة الماجستير في الولايات المتحدة في مختلف التخصصات، مع برنامج تبادل ثقافي.",
      requirements_text: "معدل لا يقل عن 3.2\nTOEFL أو IELTS\nخبرة قيادية أو مجتمعية\nثلاثة خطابات توصية",
      deadline: "2027-04-01T23:59:00Z", is_active: true, review_status: "Approved", created_at: "2026-10-01T10:00:00Z",
      keywords: ["leadership", "research", "community", "management"],
    },
    {
      id: 6, provider_id: 1, title: "منحة تشيفنينج للعلوم والتكنولوجيا", country: "UK", target_degree: "Master", required_major: "Engineering",
      min_gpa: 3.0, funding_type: "Full", funding_percentage: 100,
      description: "مسار خاص من تشيفنينج لتخصصات العلوم والتكنولوجيا والهندسة.",
      requirements_text: "بكالوريوس هندسة أو علوم\nمعدل لا يقل عن 3.0\nIELTS 6.5",
      deadline: "2026-12-20T23:59:00Z", is_active: true, review_status: "Approved", created_at: "2026-10-05T10:00:00Z",
      keywords: ["engineering", "project management", "autocad", "research"],
    },
    {
      id: 7, provider_id: 4, title: "منحة الدكتوراه في هندسة البرمجيات", country: "CA", target_degree: "PhD", required_major: "ComputerScience",
      min_gpa: 3.5, funding_type: "Partial", funding_percentage: 50,
      description: "منحة دكتوراه بحثية في هندسة البرمجيات مع فرصة عمل كمساعد تدريس.",
      requirements_text: "ماجستير في علوم الحاسب\nمعدل لا يقل عن 3.5\nمقترح بحثي",
      deadline: "2027-05-01T23:59:00Z", is_active: true, review_status: "Approved", created_at: "2026-10-10T10:00:00Z",
      keywords: ["research", "software engineering", "python", "java"],
    },
    {
      id: 8, provider_id: 2, title: "منحة البكالوريوس في الهندسة بألمانيا", country: "DE", target_degree: "Bachelor", required_major: "Engineering",
      min_gpa: 2.8, funding_type: "Partial", funding_percentage: 60,
      description: "منحة جزئية لدراسة البكالوريوس في الهندسة باللغة الإنجليزية في ألمانيا.",
      requirements_text: "شهادة الثانوية العامة بمجموع مرتفع\nIELTS 6.0",
      deadline: "2027-02-28T23:59:00Z", is_active: true, review_status: "Approved", created_at: "2026-10-15T10:00:00Z",
      keywords: ["engineering", "mathematics", "physics"],
    },
    {
      id: 9, provider_id: 3, title: "منحة القيادات الشابة لإدارة الأعمال", country: "EU", target_degree: "Master", required_major: "BusinessAdministration",
      min_gpa: 3.0, funding_type: "Full", funding_percentage: 100,
      description: "منحة جديدة لإدارة الأعمال الدولية — في انتظار مراجعة المشرف.",
      requirements_text: "بكالوريوس تجارة أو إدارة أعمال\nخبرة قيادية\nIELTS 6.5",
      deadline: "2027-03-15T23:59:00Z", is_active: true, review_status: "Pending", created_at: "2026-11-28T10:00:00Z",
      keywords: ["leadership", "management", "business"],
    },
    {
      id: 10, provider_id: 1, title: "منحة تشيفنينج للقيادات النسائية 2026", country: "UK", target_degree: "Master", required_major: "PublicPolicy",
      min_gpa: 3.0, funding_type: "Full", funding_percentage: 100,
      description: "دورة سابقة (مغلقة).",
      requirements_text: "معدل لا يقل عن 3.0",
      deadline: "2026-06-30T23:59:00Z", is_active: false, review_status: "Approved", created_at: "2026-03-01T10:00:00Z",
      keywords: ["leadership", "policy"],
    },
  ];

  const applications = [
    { id: 1, scholarship_id: 1, student_user_id: 2, ai_match_score: 92.4, statement_of_purpose: "أطمح لدراسة الماجستير في علوم الحاسب والذكاء الاصطناعي لتطوير حلول تقنية تخدم مجتمعي…", status: "Shortlisted", applied_at: "2026-11-05T10:00:00Z" },
    { id: 2, scholarship_id: 4, student_user_id: 2, ai_match_score: 81.2, statement_of_purpose: "أرغب في التخصص في علوم البيانات…", status: "Pending", applied_at: "2026-11-12T10:00:00Z" },
    { id: 3, scholarship_id: 1, student_user_id: 3, ai_match_score: 89.1, statement_of_purpose: "خبرتي في القيادة والعمل التطوعي…", status: "Pending", applied_at: "2026-11-06T10:00:00Z" },
    { id: 4, scholarship_id: 1, student_user_id: 4, ai_match_score: 63.5, statement_of_purpose: "أسعى لتطوير مهاراتي الهندسية…", status: "Pending", applied_at: "2026-11-08T10:00:00Z" },
    { id: 5, scholarship_id: 1, student_user_id: 5, ai_match_score: 78.0, statement_of_purpose: "شاركت في عدة مبادرات مجتمعية…", status: "Accepted", applied_at: "2026-11-02T10:00:00Z" },
    { id: 6, scholarship_id: 2, student_user_id: 5, ai_match_score: 71.3, statement_of_purpose: "اهتمامي بالذكاء الاصطناعي…", status: "Rejected", applied_at: "2026-10-28T10:00:00Z" },
    { id: 7, scholarship_id: 6, student_user_id: 4, ai_match_score: 84.6, statement_of_purpose: "خبرتي في إدارة المشروعات الهندسية…", status: "Pending", applied_at: "2026-11-15T10:00:00Z" },
  ];

  // Saved scholarships (student_user_id → scholarship ids). Needs a new table on the backend.
  const saved = { 2: [3] };

  // Historical numbers for the admin chart (mock-only, merged with live data).
  const monthlyApplicationsHistory = [
    { month: "2026-07", count: 120 },
    { month: "2026-08", count: 210 },
    { month: "2026-09", count: 340 },
    { month: "2026-10", count: 295 },
    { month: "2026-11", count: 410 },
    { month: "2026-12", count: 0 },
  ];

  return {
    users,
    providers,
    studentProfiles,
    scholarships,
    applications,
    saved,
    monthlyApplicationsHistory,
    sequences: { user: 13, provider: 7, scholarship: 10, application: 7 },
  };
}
