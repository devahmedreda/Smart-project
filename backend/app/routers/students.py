from __future__ import annotations

import re
import uuid
from datetime import datetime, timezone
from pathlib import Path

from fastapi import APIRouter, Depends, File, Query, Response, UploadFile
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..config import MAX_CV_BYTES, UPLOAD_DIR
from ..database import get_db
from ..errors import AppError
from ..models import Application, Provider, SavedScholarship, Scholarship, StudentProfile, User
from ..schemas import StudentProfileInput
from ..security import require_roles
from ..services import (
    extract_cv,
    extract_skills,
    iso,
    page_slice,
    profile_dict,
    scholarship_dict,
    scholarship_is_public,
    scholarship_match,
)

router = APIRouter(prefix="/students", tags=["Students"])


def _profile(db: Session, user: User) -> StudentProfile:
    profile = db.get(StudentProfile, user.id)
    if profile is None:
        profile = StudentProfile(user_id=user.id)
        db.add(profile)
        db.commit()
        db.refresh(profile)
    return profile


@router.get("/profile")
def get_profile(db: Session = Depends(get_db), user: User = Depends(require_roles("Student"))):
    return profile_dict(_profile(db, user))


@router.put("/profile")
def update_profile(
    payload: StudentProfileInput,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("Student")),
):
    profile = _profile(db, user)
    profile.degree_level = payload.degree_level
    profile.major = payload.major
    profile.gpa = payload.gpa
    profile.english_score = payload.english_score
    profile.skills = payload.skills
    db.commit()
    db.refresh(profile)
    return profile_dict(profile)


@router.post("/cv-upload")
async def upload_cv(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("Student")),
):
    original_name = Path((file.filename or "cv.pdf").replace("\\", "/")).name
    if not original_name.lower().endswith(".pdf"):
        raise AppError(415, "INVALID_FILE_TYPE", "Only PDF files are allowed")

    chunks: list[bytes] = []
    total = 0
    while chunk := await file.read(64 * 1024):
        total += len(chunk)
        if total > MAX_CV_BYTES:
            raise AppError(413, "FILE_TOO_LARGE", "CV files must not exceed 5 MB")
        chunks.append(chunk)
    pdf_bytes = b"".join(chunks)
    if not pdf_bytes.startswith(b"%PDF"):
        raise AppError(415, "INVALID_FILE_TYPE", "The uploaded file does not have a PDF signature")
    text = extract_cv(pdf_bytes)
    extracted = extract_skills(text)

    profile = _profile(db, user)
    retained = [skill for skill in (profile.skills or []) if skill.casefold() not in {item.casefold() for item in extracted}]
    profile.skills = list(dict.fromkeys([*retained, *extracted]))[:30]
    profile.extracted_cv_text = text
    profile.cv_file_name = re.sub(r"[\x00-\x1f]", "", original_name)[:255]
    profile.cv_file_size = total
    profile.cv_uploaded_at = datetime.now(timezone.utc)
    stored_name = f"{uuid.uuid4().hex}.pdf"
    upload_directory = Path(UPLOAD_DIR)
    upload_directory.mkdir(parents=True, exist_ok=True)
    destination = upload_directory / stored_name
    old_stored_name = profile.cv_stored_name
    try:
        destination.write_bytes(pdf_bytes)
        profile.cv_stored_name = stored_name
        db.commit()
        db.refresh(profile)
    except Exception:
        db.rollback()
        destination.unlink(missing_ok=True)
        raise

    if old_stored_name:
        (upload_directory / Path(old_stored_name).name).unlink(missing_ok=True)
    return {
        "cv_file_name": profile.cv_file_name,
        "cv_file_size": profile.cv_file_size,
        "cv_uploaded_at": iso(profile.cv_uploaded_at),
        "extracted_cv_text": profile.extracted_cv_text,
        "skills": profile.skills or [],
        "completion": profile_dict(profile)["completion"],
    }


@router.get("/recommendations")
def recommendations(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=9, ge=1, le=50),
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("Student")),
):
    items = []
    for scholarship in db.scalars(select(Scholarship).where(Scholarship.is_deleted.is_(False))).all():
        if not scholarship_is_public(scholarship):
            continue
        item = scholarship_dict(db, scholarship, user)
        if item["match"]["is_eligible"]:
            items.append(item)
    items.sort(key=lambda item: item["match"]["match_score"] or 0, reverse=True)
    return page_slice(items, page, page_size)


@router.get("/applications")
def my_applications(db: Session = Depends(get_db), user: User = Depends(require_roles("Student"))):
    applications = db.scalars(
        select(Application)
        .where(Application.student_user_id == user.id)
        .order_by(Application.applied_at.desc(), Application.id.desc())
    ).all()
    items = []
    for application in applications:
        scholarship = db.get(Scholarship, application.scholarship_id)
        provider = db.get(Provider, scholarship.provider_id) if scholarship else None
        items.append(
            {
                "id": application.id,
                "scholarship_id": application.scholarship_id,
                "scholarship_title": scholarship.title if scholarship else "",
                "provider_name": provider.organization_name if provider else "",
                "country": scholarship.country if scholarship else "",
                "ai_match_score": application.ai_match_score,
                "status": application.status,
                "applied_at": iso(application.applied_at),
                "deadline": iso(scholarship.deadline) if scholarship else None,
            }
        )
    return {"items": items, "total": len(items)}


@router.get("/saved-scholarships")
def saved_scholarships(db: Session = Depends(get_db), user: User = Depends(require_roles("Student"))):
    saved = db.scalars(
        select(SavedScholarship).where(SavedScholarship.user_id == user.id).order_by(SavedScholarship.created_at.desc())
    ).all()
    items = []
    for entry in saved:
        scholarship = db.get(Scholarship, entry.scholarship_id)
        if scholarship and scholarship_is_public(scholarship):
            items.append(scholarship_dict(db, scholarship, user))
    return {"items": items, "total": len(items)}


@router.post("/saved-scholarships/{scholarship_id}", status_code=201)
def save_scholarship(
    scholarship_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("Student")),
):
    scholarship = db.get(Scholarship, scholarship_id)
    if scholarship is None or scholarship.is_deleted:
        raise AppError(404, "NOT_FOUND", "Scholarship not found")
    if db.get(SavedScholarship, (user.id, scholarship_id)) is None:
        db.add(SavedScholarship(user_id=user.id, scholarship_id=scholarship_id))
        try:
            db.commit()
        except IntegrityError:
            db.rollback()  # A concurrent duplicate save is still a successful idempotent save.
            if db.get(SavedScholarship, (user.id, scholarship_id)) is None:
                raise
    return {"scholarship_id": scholarship_id, "is_saved": True}


@router.delete("/saved-scholarships/{scholarship_id}", status_code=204)
def unsave_scholarship(
    scholarship_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("Student")),
):
    saved = db.get(SavedScholarship, (user.id, scholarship_id))
    if saved is not None:
        db.delete(saved)
        db.commit()
    return Response(status_code=204)
