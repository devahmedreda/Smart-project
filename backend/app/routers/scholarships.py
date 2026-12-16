from __future__ import annotations

from typing import Literal

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..errors import AppError
from ..models import Application, Provider, Scholarship, StudentProfile, User
from ..schemas import ScholarshipCreate, ScholarshipUpdate
from ..security import get_optional_user, require_roles
from ..services import (
    as_utc,
    iso,
    owned_scholarship,
    page_slice,
    provider_for_user,
    scholarship_dict,
    scholarship_is_public,
)

router = APIRouter(prefix="/scholarships", tags=["Scholarships"])


@router.get("")
def list_scholarships(
    q: str = "",
    country: str | None = None,
    degree: list[str] = Query(default=[]),
    funding: list[str] = Query(default=[]),
    major: str | None = None,
    sort: Literal["newest", "deadline", "match"] = "newest",
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=9, ge=1, le=50),
    db: Session = Depends(get_db),
    viewer: User | None = Depends(get_optional_user),
):
    query = select(Scholarship).where(Scholarship.is_deleted.is_(False), Scholarship.is_active.is_(True), Scholarship.review_status == "Approved")
    if country:
        query = query.where(Scholarship.country == country)
    if degree:
        query = query.where(Scholarship.target_degree.in_(degree))
    if funding:
        query = query.where(Scholarship.funding_type.in_(funding))
    if major:
        query = query.where((Scholarship.required_major == major) | (Scholarship.required_major == "Any"))

    rows = db.scalars(query).all()
    needle = q.strip().casefold()
    items = []
    for scholarship in rows:
        provider = db.get(Provider, scholarship.provider_id)
        if needle and needle not in " ".join(
            [scholarship.title, scholarship.description, provider.organization_name if provider else ""]
        ).casefold():
            continue
        items.append(scholarship_dict(db, scholarship, viewer))

    if sort == "match" and viewer is not None and viewer.role == "Student":
        items.sort(key=lambda item: item["match"]["match_score"] if item["match"]["match_score"] is not None else -1, reverse=True)
    elif sort == "deadline":
        items.sort(key=lambda item: item["deadline"] or "")
    else:
        items.sort(key=lambda item: item["created_at"] or "", reverse=True)
    return page_slice(items, page, page_size)


@router.get("/{scholarship_id}/applicants")
def scholarship_applicants(
    scholarship_id: int,
    status: Literal["Pending", "Shortlisted", "Accepted", "Rejected"] | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("Provider", "Admin")),
):
    scholarship = db.get(Scholarship, scholarship_id)
    if scholarship is None or scholarship.is_deleted:
        raise AppError(404, "NOT_FOUND", "Scholarship not found")
    if user.role == "Provider":
        owned_scholarship(db, user, scholarship_id)

    applications = db.scalars(select(Application).where(Application.scholarship_id == scholarship.id)).all()
    counts = {
        value: sum(1 for application in applications if application.status == value)
        for value in ("Pending", "Shortlisted", "Accepted", "Rejected")
    }
    filtered = [application for application in applications if status is None or application.status == status]
    filtered.sort(key=lambda application: (application.ai_match_score, application.applied_at), reverse=True)
    items = []
    for application in filtered:
        student = db.get(User, application.student_user_id)
        profile = db.get(StudentProfile, application.student_user_id)
        items.append(
            {
                "application_id": application.id,
                "student_user_id": application.student_user_id,
                "full_name": student.full_name if student else "",
                "email": student.email if student else "",
                "gpa": profile.gpa if profile else None,
                "major": profile.major if profile else None,
                "english_score": profile.english_score if profile else None,
                "ai_match_score": application.ai_match_score,
                "status": application.status,
                "applied_at": iso(application.applied_at),
                "statement_of_purpose": application.statement_of_purpose,
            }
        )
    return {
        "scholarship": {"id": scholarship.id, "title": scholarship.title, "deadline": iso(scholarship.deadline)},
        "counts": counts,
        "items": items,
        "total": len(items),
    }


@router.post("", status_code=201)
def create_scholarship(
    payload: ScholarshipCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("Provider")),
):
    provider = provider_for_user(db, user)
    if not provider.is_verified:
        raise AppError(403, "PROVIDER_NOT_VERIFIED", "Provider verification is required before publishing scholarships")
    scholarship = Scholarship(
        provider_id=provider.id,
        title=payload.title.strip(),
        country=payload.country.strip().upper(),
        target_degree=payload.target_degree,
        required_major=payload.required_major.strip(),
        min_gpa=payload.min_gpa,
        funding_type=payload.funding_type,
        funding_percentage=100 if payload.funding_type == "Full" else payload.funding_percentage,
        description=payload.description.strip(),
        requirements_text=payload.requirements_text.strip(),
        deadline=as_utc(payload.deadline),
        is_active=True,
        review_status="Pending",
    )
    db.add(scholarship)
    db.commit()
    db.refresh(scholarship)
    return scholarship_dict(db, scholarship, user)


@router.get("/{scholarship_id}")
def get_scholarship(
    scholarship_id: int,
    db: Session = Depends(get_db),
    viewer: User | None = Depends(get_optional_user),
):
    scholarship = db.get(Scholarship, scholarship_id)
    if scholarship is None or scholarship.is_deleted:
        raise AppError(404, "NOT_FOUND", "Scholarship not found")
    provider = db.get(Provider, scholarship.provider_id)
    can_see_hidden = bool(
        viewer
        and (viewer.role == "Admin" or (viewer.role == "Provider" and provider and provider.user_id == viewer.id))
    )
    if not scholarship_is_public(scholarship) and not can_see_hidden:
        raise AppError(404, "NOT_FOUND", "Scholarship not found")
    return scholarship_dict(db, scholarship, viewer)


@router.patch("/{scholarship_id}")
def update_scholarship(
    scholarship_id: int,
    payload: ScholarshipUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("Provider")),
):
    scholarship = owned_scholarship(db, user, scholarship_id)
    values = payload.model_dump(exclude_unset=True)
    final_funding_type = values.get("funding_type", scholarship.funding_type)
    final_funding_percentage = values.get("funding_percentage", scholarship.funding_percentage)
    if final_funding_type == "Full" and final_funding_percentage not in (None, 100):
        raise AppError(422, "VALIDATION_ERROR", "Full funding must have a 100 percent funding rate")
    nullable = {"funding_percentage", "description"}
    for key, value in values.items():
        if value is None and key not in nullable:
            raise AppError(422, "VALIDATION_ERROR", f"{key} cannot be null")
        if key == "description" and value is None:
            value = ""
        if isinstance(value, str):
            value = value.strip()
        if key == "country" and value:
            value = value.upper()
        if key == "deadline" and value is not None:
            value = as_utc(value)
        setattr(scholarship, key, value)
    if "funding_type" in values and "funding_percentage" not in values:
        scholarship.funding_percentage = 100 if scholarship.funding_type == "Full" else None
    elif final_funding_type == "Full":
        scholarship.funding_percentage = 100
    db.commit()
    db.refresh(scholarship)
    return scholarship_dict(db, scholarship, user)


@router.delete("/{scholarship_id}", status_code=204)
def delete_scholarship(
    scholarship_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("Provider")),
):
    scholarship = owned_scholarship(db, user, scholarship_id)
    scholarship.is_active = False
    scholarship.is_deleted = True
    db.commit()
    return Response(status_code=204)
