from __future__ import annotations

import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import select

from . import models  # noqa: F401 — registers every ORM table before create_all.
from .config import APP_ENV, CORS_ORIGINS, SECRET_KEY, SEED_DEMO_DATA
from .database import Base, SessionLocal, engine
from .errors import install_error_handlers
from .models import Application, ApplicationStatusHistory
from .routers import auth, public, scholarships, students, workflows
from .seed import seed_demo_data

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("smart_scholarships")


def _backfill_application_status_history() -> None:
    """Record a one-time snapshot for applications created before the history table existed."""
    with SessionLocal() as db:
        applications = db.scalars(select(Application)).all()
        for application in applications:
            has_history = db.scalar(
                select(ApplicationStatusHistory.id)
                .where(ApplicationStatusHistory.application_id == application.id)
                .limit(1)
            )
            if has_history is None:
                db.add(
                    ApplicationStatusHistory(
                        application_id=application.id,
                        previous_status=None,
                        new_status=application.status,
                        changed_by_user_id=None,
                        note="Status snapshot from database upgrade; original actor unknown",
                        changed_at=application.applied_at,
                    )
                )
        db.commit()

app = FastAPI(
    title="Smart Scholarships API",
    description="Backend API for the Smart International Scholarships platform.",
    version="1.0.0",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type", "Accept", "Accept-Language"],
)
install_error_handlers(app)

@app.on_event("startup")
def initialize_application() -> None:
    if APP_ENV == "production" and (SECRET_KEY.startswith("dev-only") or len(SECRET_KEY) < 32):
        raise RuntimeError("Set a random SECRET_KEY with at least 32 characters before production startup")
    if APP_ENV == "production" and SEED_DEMO_DATA:
        raise RuntimeError("Set SEED_DEMO_DATA=false before production startup")
    Base.metadata.create_all(bind=engine)
    _backfill_application_status_history()
    if SEED_DEMO_DATA:
        with SessionLocal() as db:
            seed_demo_data(db)


@app.get("/healthz", tags=["Health"])
def health():
    return {"status": "ok"}


@app.get("/api/v1/healthz", tags=["Health"])
def api_health():
    return {"status": "ok"}


app.include_router(auth.router, prefix="/api/v1")
app.include_router(public.router, prefix="/api/v1")
app.include_router(students.router, prefix="/api/v1")
app.include_router(scholarships.router, prefix="/api/v1")
app.include_router(workflows.applications_router, prefix="/api/v1")
app.include_router(workflows.providers_router, prefix="/api/v1")
app.include_router(workflows.admin_router, prefix="/api/v1")
