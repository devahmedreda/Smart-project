from __future__ import annotations

import re
from datetime import datetime, timezone

import fitz
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .config import MAX_CV_BYTES
from .errors import AppError
from .models import Application, Provider, SavedScholarship, Scholarship, StudentProfile, User

SKILL_TERMS = (
    "python", "java", "javascript", "typescript", "sql", "nosql", "fastapi", "django", "flask",
    "machine learning", "deep learning", "artificial intelligence", "data analysis", "data science",
    "statistics", "research", "leadership", "management", "project management", "communication",
    "teamwork", "public policy", "economics", "business", "finance", "marketing", "accounting",
    "engineering", "autocad", "matlab", "cloud computing", "aws", "azure", "docker", "git",
    "cybersecurity", "networking", "computer vision", "natural language processing", "nlp",
    "html", "css", "react", "node.js", "c++", "c#", "problem solving", "community service",
    "volunteering", "teaching", "medicine", "biology", "chemistry", "physics", "writing",
)


def as_utc(value: datetime | None) -> datetime | None:
    if value is None:
        return None
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)


def iso(value: datetime | None) -> str | None:
    normalized = as_utc(value)
    return normalized.isoformat().replace("+00:00", "Z") if normalized else None


def profile_completion(profile: StudentProfile | None) -> int:
    if profile is None:
        return 0
    return (
        (20 if profile.degree_level else 0)
        + (20 if profile.major else 0)
        + (20 if profile.gpa is not None else 0)
        + (10 if profile.english_score is not None else 0)
        + (10 if profile.skills else 0)
        + (20 if profile.cv_file_name else 0)
    )


def profile_ready(profile: StudentProfile | None) -> bool:
    return bool(profile and profile.degree_level and profile.gpa is not None and profile.cv_file_name)


def profile_dict(profile: StudentProfile) -> dict:
    return {
        "user_id": profile.user_id,
        "degree_level": profile.degree_level,
        "major": profile.major,
        "gpa": profile.gpa,
        "english_score": profile.english_score,
        "skills": profile.skills or [],
        "extracted_cv_text": profile.extracted_cv_text or "",
        "cv_file_name": profile.cv_file_name,
        "cv_file_size": profile.cv_file_size,
        "cv_uploaded_at": iso(profile.cv_uploaded_at),
        "completion": profile_completion(profile),
    }


def public_user(db: Session, user: User) -> dict:
    result = {
        "id": user.id,
        "full_name": user.full_name,
        "email": user.email,
        "role": user.role,
        "created_at": iso(user.created_at),
    }
    if user.role == "Provider":
        provider = db.scalar(select(Provider).where(Provider.user_id == user.id))
        result["provider"] = (
            {
                "id": provider.id,
                "organization_name": provider.organization_name,
                "is_verified": provider.is_verified,
            }
            if provider
            else None
        )
    return result


def scholarship_is_public(scholarship: Scholarship) -> bool:
    return scholarship.is_active and not scholarship.is_deleted and scholarship.review_status == "Approved"


def scholarship_match(profile: StudentProfile | None, scholarship: Scholarship) -> dict:
    if not profile_ready(profile):
        return {
            "match_score": None,
            "gpa_score": 0,
            "similarity_score": 0,
            "is_eligible": False,
            "reasons": [],
            "weaknesses": [{"code": "PROFILE_INCOMPLETE", "params": {}}],
        }

    assert profile is not None and profile.gpa is not None
    reasons: list[dict] = []
    weaknesses: list[dict] = []
    if profile.gpa >= scholarship.min_gpa:
        gpa_score = 30.0
        reasons.append({"code": "GPA_OK", "params": {"gpa": profile.gpa, "min": scholarship.min_gpa}})
    else:
        gpa_score = min(20.0, profile.gpa / max(scholarship.min_gpa, 0.01) * 20)
        weaknesses.append({"code": "GPA_BELOW_MIN", "params": {"gpa": profile.gpa, "min": scholarship.min_gpa}})

    degree_ok = profile.degree_level == scholarship.target_degree
    if degree_ok:
        reasons.append({"code": "DEGREE_OK", "params": {"degree": scholarship.target_degree}})
    else:
        weaknesses.append({"code": "DEGREE_MISMATCH", "params": {"degree": scholarship.target_degree}})
    if scholarship.required_major == "Any" or profile.major == scholarship.required_major:
        reasons.append({"code": "MAJOR_OK", "params": {"major": profile.major or "Any"}})

    cv_and_skills = " ".join([*(profile.skills or []), profile.extracted_cv_text or ""]).casefold()
    haystack = f"{scholarship.title} {scholarship.description} {scholarship.requirements_text}".casefold()
    required = [term for term in SKILL_TERMS if re.search(r"(?<!\w)" + re.escape(term) + r"(?!\w)", haystack)]
    matched = [term for term in required if re.search(r"(?<!\w)" + re.escape(term) + r"(?!\w)", cv_and_skills)]
    missing = [term for term in required if term not in matched]
    similarity = 0.5 if not required else 0.35 + 0.60 * len(matched) / len(required)
    if matched:
        reasons.append({"code": "SKILLS_MATCHED", "params": {"skills": ", ".join(matched[:8])}})
    if missing:
        weaknesses.append({"code": "SKILLS_MISSING", "params": {"skills": ", ".join(missing[:4])}})

    similarity_score = round(max(0, min(70, similarity * 70)), 2)
    gpa_score = round(gpa_score, 2)
    return {
        "match_score": round(min(100, gpa_score + similarity_score), 2),
        "gpa_score": gpa_score,
        "similarity_score": similarity_score,
        "is_eligible": degree_ok and profile.gpa >= scholarship.min_gpa,
        "reasons": reasons,
        "weaknesses": weaknesses,
    }


def scholarship_dict(db: Session, scholarship: Scholarship, viewer: User | None = None) -> dict:
    provider = db.get(Provider, scholarship.provider_id)
    applicants_count = db.scalar(
        select(func.count(Application.id)).where(Application.scholarship_id == scholarship.id)
    ) or 0
    result = {
        "id": scholarship.id,
        "provider_id": scholarship.provider_id,
        "provider_name": provider.organization_name if provider else "",
        "provider_verified": bool(provider and provider.is_verified),
        "title": scholarship.title,
        "description": scholarship.description,
        "country": scholarship.country,
        "target_degree": scholarship.target_degree,
        "required_major": scholarship.required_major,
        "min_gpa": scholarship.min_gpa,
        "funding_type": scholarship.funding_type,
        "funding_percentage": scholarship.funding_percentage,
        "requirements_text": scholarship.requirements_text,
        "deadline": iso(scholarship.deadline),
        "is_active": scholarship.is_active,
        "review_status": scholarship.review_status,
        "created_at": iso(scholarship.created_at),
        "applicants_count": applicants_count,
    }
    if viewer is not None and viewer.role == "Student":
        profile = db.get(StudentProfile, viewer.id)
        application = db.scalar(
            select(Application).where(
                Application.scholarship_id == scholarship.id,
                Application.student_user_id == viewer.id,
            )
        )
        saved = db.get(SavedScholarship, (viewer.id, scholarship.id))
        result.update(
            match=scholarship_match(profile, scholarship),
            is_saved=saved is not None,
            application={
                "id": application.id,
                "status": application.status,
                "applied_at": iso(application.applied_at),
            }
            if application
            else None,
        )
    return result


def page_slice(query, page: int, page_size: int) -> dict:
    total = len(query)
    start = (page - 1) * page_size
    return {"items": query[start : start + page_size], "total": total, "page": page, "page_size": page_size}


def provider_for_user(db: Session, user: User) -> Provider:
    provider = db.scalar(select(Provider).where(Provider.user_id == user.id))
    if provider is None:
        raise AppError(404, "NOT_FOUND", "Provider profile not found")
    return provider


def owned_scholarship(db: Session, user: User, scholarship_id: int) -> Scholarship:
    scholarship = db.get(Scholarship, scholarship_id)
    if scholarship is None or scholarship.is_deleted:
        raise AppError(404, "NOT_FOUND", "Scholarship not found")
    provider = provider_for_user(db, user)
    if scholarship.provider_id != provider.id:
        raise AppError(403, "FORBIDDEN", "You do not own this scholarship")
    return scholarship


def extract_cv(pdf_bytes: bytes) -> str:
    try:
        document = fitz.open(stream=pdf_bytes, filetype="pdf")
        text = "\n".join(page.get_text("text") for page in document)
        document.close()
    except Exception as exc:
        raise AppError(415, "INVALID_FILE_TYPE", "The uploaded file is not a readable PDF") from exc
    text = re.sub(r"\s+", " ", text).strip()
    if not text:
        raise AppError(422, "SCANNED_PDF", "The PDF has no selectable text; upload a text-based PDF")
    return text[:200_000]


def extract_skills(text: str) -> list[str]:
    folded = text.casefold()
    found = [term.title() for term in SKILL_TERMS if re.search(r"(?<!\w)" + re.escape(term) + r"(?!\w)", folded)]
    return found[:30]
