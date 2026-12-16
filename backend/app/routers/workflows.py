from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..database import get_db
from ..errors import AppError
from ..models import Application, ApplicationStatusHistory, Provider, Scholarship, StudentProfile, User
from ..schemas import ApplicationInput, ApplicationStatusInput, ProviderVerificationInput, ScholarshipReviewInput
from ..security import require_roles
from ..services import (
    as_utc,
    iso,
    owned_scholarship,
    profile_ready,
    provider_for_user,
    scholarship_dict,
    scholarship_is_public,
    scholarship_match,
)

applications_router = APIRouter(prefix="/applications", tags=["Applications"])
providers_router = APIRouter(prefix="/providers", tags=["Providers"])
admin_router = APIRouter(prefix="/admin", tags=["Administration"])


@applications_router.post("/apply", status_code=201)
def apply(
    payload: ApplicationInput,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("Student")),
):
    scholarship = db.get(Scholarship, payload.scholarship_id)
    if scholarship is None or not scholarship_is_public(scholarship):
        raise AppError(404, "NOT_FOUND", "Scholarship not found")
    deadline = as_utc(scholarship.deadline)
    if deadline and deadline < datetime.now(timezone.utc):
        raise AppError(400, "DEADLINE_PASSED", "The application deadline has passed")
    profile = db.get(StudentProfile, user.id)
    if not profile_ready(profile):
        raise AppError(400, "PROFILE_INCOMPLETE", "Complete your academic profile and upload your CV before applying")
    existing = db.scalar(
        select(Application.id).where(
            Application.scholarship_id == scholarship.id,
            Application.student_user_id == user.id,
        )
    )
    if existing is not None:
        raise AppError(409, "ALREADY_APPLIED", "You have already applied to this scholarship")

    match = scholarship_match(profile, scholarship)
    application = Application(
        scholarship_id=scholarship.id,
        student_user_id=user.id,
        ai_match_score=match["match_score"] or 0,
        statement_of_purpose=payload.statement_of_purpose,
        status="Pending",
    )
    db.add(application)
    try:
        db.flush()
        db.add(
            ApplicationStatusHistory(
                application_id=application.id,
                previous_status=None,
                new_status=application.status,
                changed_by_user_id=user.id,
                note="Application submitted",
            )
        )
        db.commit()
        db.refresh(application)
    except IntegrityError as exc:
        db.rollback()
        raise AppError(409, "ALREADY_APPLIED", "You have already applied to this scholarship") from exc
    return {
        "id": application.id,
        "scholarship_id": application.scholarship_id,
        "student_user_id": application.student_user_id,
        "ai_match_score": application.ai_match_score,
        "statement_of_purpose": application.statement_of_purpose,
        "status": application.status,
        "applied_at": iso(application.applied_at),
    }


@applications_router.patch("/{application_id}/status")
def change_application_status(
    application_id: int,
    payload: ApplicationStatusInput,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("Provider")),
):
    application = db.get(Application, application_id)
    if application is None:
        raise AppError(404, "NOT_FOUND", "Application not found")
    owned_scholarship(db, user, application.scholarship_id)
    previous_status = application.status
    if previous_status != payload.status:
        application.status = payload.status
        db.add(
            ApplicationStatusHistory(
                application_id=application.id,
                previous_status=previous_status,
                new_status=payload.status,
                changed_by_user_id=user.id,
            )
        )
    db.commit()
    db.refresh(application)
    return {
        "id": application.id,
        "scholarship_id": application.scholarship_id,
        "student_user_id": application.student_user_id,
        "ai_match_score": application.ai_match_score,
        "statement_of_purpose": application.statement_of_purpose,
        "status": application.status,
        "applied_at": iso(application.applied_at),
    }


@providers_router.get("/me/scholarships")
def my_scholarships(db: Session = Depends(get_db), user: User = Depends(require_roles("Provider"))):
    provider = provider_for_user(db, user)
    scholarships = db.scalars(
        select(Scholarship)
        .where(Scholarship.provider_id == provider.id, Scholarship.is_deleted.is_(False))
        .order_by(Scholarship.created_at.desc())
    ).all()
    items = [scholarship_dict(db, scholarship, user) for scholarship in scholarships]
    return {"items": items, "total": len(items)}


@providers_router.get("/me/stats")
def provider_stats(db: Session = Depends(get_db), user: User = Depends(require_roles("Provider"))):
    provider = provider_for_user(db, user)
    scholarship_ids = db.scalars(
        select(Scholarship.id).where(Scholarship.provider_id == provider.id, Scholarship.is_deleted.is_(False))
    ).all()
    applications = db.scalars(select(Application).where(Application.scholarship_id.in_(scholarship_ids))).all() if scholarship_ids else []
    return {
        "scholarships_count": len(scholarship_ids),
        "applicants_count": len(applications),
        "shortlisted_count": sum(application.status == "Shortlisted" for application in applications),
        "accepted_count": sum(application.status == "Accepted" for application in applications),
    }


@admin_router.get("/stats")
def admin_stats(db: Session = Depends(get_db), _user: User = Depends(require_roles("Admin"))):
    users = db.scalars(select(User)).all()
    providers = db.scalars(select(Provider)).all()
    scholarships = db.scalars(select(Scholarship).where(Scholarship.is_deleted.is_(False))).all()
    applications = db.scalars(select(Application)).all()
    now = datetime.now(timezone.utc)
    month_keys = []
    year, month = now.year, now.month
    for _ in range(6):
        month_keys.append(f"{year:04d}-{month:02d}")
        month -= 1
        if month == 0:
            year -= 1
            month = 12
    month_keys.reverse()
    monthly = [
        {
            "month": key,
            "count": sum(1 for application in applications if iso(application.applied_at).startswith(key)),
        }
        for key in month_keys
    ]
    scores = [application.ai_match_score for application in applications]
    return {
        "students_count": sum(user.role == "Student" for user in users),
        "providers_count": len(providers),
        "verified_providers_count": sum(provider.is_verified for provider in providers),
        "pending_providers_count": sum(not provider.is_verified for provider in providers),
        "scholarships_count": sum(scholarship_is_public(scholarship) for scholarship in scholarships),
        "pending_scholarships_count": sum(scholarship.review_status == "Pending" for scholarship in scholarships),
        "applications_count": len(applications),
        "monthly_applications": monthly,
        "match_distribution": {
            "high": sum(score >= 80 for score in scores),
            "medium": sum(60 <= score < 80 for score in scores),
            "low": sum(score < 60 for score in scores),
        },
    }


@admin_router.get("/providers")
def list_providers(
    verified: bool | None = None,
    db: Session = Depends(get_db),
    _user: User = Depends(require_roles("Admin")),
):
    query = select(Provider)
    if verified is not None:
        query = query.where(Provider.is_verified.is_(verified))
    providers = db.scalars(query.order_by(Provider.id)).all()
    items = []
    for provider in providers:
        account = db.get(User, provider.user_id)
        count = db.scalar(select(func.count(Scholarship.id)).where(Scholarship.provider_id == provider.id)) or 0
        items.append(
            {
                "id": provider.id,
                "user_id": provider.user_id,
                "organization_name": provider.organization_name,
                "country": provider.country,
                "official_website": provider.official_website,
                "is_verified": provider.is_verified,
                "email": account.email if account else "",
                "created_at": iso(account.created_at) if account else None,
                "scholarships_count": count,
            }
        )
    return {"items": items, "total": len(items)}


@admin_router.patch("/providers/{provider_id}/verify")
def verify_provider(
    provider_id: int,
    payload: ProviderVerificationInput,
    db: Session = Depends(get_db),
    _user: User = Depends(require_roles("Admin")),
):
    provider = db.get(Provider, provider_id)
    if provider is None:
        raise AppError(404, "NOT_FOUND", "Provider not found")
    provider.is_verified = payload.is_verified
    db.commit()
    db.refresh(provider)
    return {
        "id": provider.id,
        "user_id": provider.user_id,
        "organization_name": provider.organization_name,
        "country": provider.country,
        "official_website": provider.official_website,
        "is_verified": provider.is_verified,
    }


@admin_router.get("/scholarships")
def list_pending_scholarships(
    review: str | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("Admin")),
):
    query = select(Scholarship).where(Scholarship.is_deleted.is_(False))
    if review:
        if review not in {"Pending", "Approved", "Rejected"}:
            raise AppError(422, "VALIDATION_ERROR", "review must be Pending, Approved, or Rejected")
        query = query.where(Scholarship.review_status == review)
    scholarships = db.scalars(query.order_by(Scholarship.created_at.desc())).all()
    items = [scholarship_dict(db, scholarship, user) for scholarship in scholarships]
    return {"items": items, "total": len(items)}


@admin_router.patch("/scholarships/{scholarship_id}/review")
def review_scholarship(
    scholarship_id: int,
    payload: ScholarshipReviewInput,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("Admin")),
):
    scholarship = db.get(Scholarship, scholarship_id)
    if scholarship is None or scholarship.is_deleted:
        raise AppError(404, "NOT_FOUND", "Scholarship not found")
    scholarship.review_status = payload.review_status
    db.commit()
    db.refresh(scholarship)
    return scholarship_dict(db, scholarship, user)
