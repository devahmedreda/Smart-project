from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Provider, Scholarship

router = APIRouter(prefix="/public", tags=["Public"])


@router.get("/stats")
def public_stats(db: Session = Depends(get_db)):
    public_filter = (
        Scholarship.is_deleted.is_(False),
        Scholarship.is_active.is_(True),
        Scholarship.review_status == "Approved",
    )
    return {
        "scholarships_count": db.scalar(select(func.count(Scholarship.id)).where(*public_filter)) or 0,
        "providers_count": db.scalar(select(func.count(Provider.id)).where(Provider.is_verified.is_(True))) or 0,
        "countries_count": db.scalar(select(func.count(func.distinct(Scholarship.country))).where(*public_filter)) or 0,
    }
