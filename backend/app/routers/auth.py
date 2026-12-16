from __future__ import annotations

import re
import threading
import time
from collections import defaultdict, deque

from fastapi import APIRouter, Depends, Request
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..config import RATE_LIMIT_ATTEMPTS, RATE_LIMIT_SECONDS
from ..database import get_db
from ..errors import AppError
from ..models import Provider, StudentProfile, User
from ..schemas import LoginInput, RegisterInput
from ..security import create_access_token, hash_password, require_roles, verify_password
from ..services import public_user

router = APIRouter(prefix="/auth", tags=["Authentication"])
_login_attempts: dict[str, deque[float]] = defaultdict(deque)
_login_lock = threading.Lock()


def _check_password_strength(password: str) -> bool:
    return (
        len(password) >= 8
        and len(password.encode("utf-8")) <= 72
        and re.search(r"[a-z]", password) is not None
        and re.search(r"[A-Z]", password) is not None
        and re.search(r"\d", password) is not None
    )


def _rate_key(request: Request, email: str) -> str:
    address = request.client.host if request.client else "unknown"
    return f"{address}:{email.lower()}"


def _allow_login(key: str) -> bool:
    now = time.monotonic()
    with _login_lock:
        stale = [item for item, history in _login_attempts.items() if not history or now - history[-1] >= RATE_LIMIT_SECONDS]
        for item in stale:
            _login_attempts.pop(item, None)
        history = _login_attempts[key]
        while history and now - history[0] >= RATE_LIMIT_SECONDS:
            history.popleft()
        return len(history) < RATE_LIMIT_ATTEMPTS


def _record_failed_login(key: str) -> None:
    with _login_lock:
        _login_attempts[key].append(time.monotonic())


def _clear_login_failures(key: str) -> None:
    with _login_lock:
        _login_attempts.pop(key, None)


@router.post("/register", status_code=201)
def register(payload: RegisterInput, db: Session = Depends(get_db)):
    if not _check_password_strength(payload.password):
        raise AppError(422, "WEAK_PASSWORD", "Password must contain at least 8 characters, upper and lower case letters, and a digit")
    if payload.role == "Provider" and (not payload.organization_name or not payload.organization_name.strip() or not payload.country):
        raise AppError(422, "VALIDATION_ERROR", "Provider registration requires organization_name and country")
    if db.scalar(select(User.id).where(User.email == payload.email)) is not None:
        raise AppError(409, "EMAIL_EXISTS", "An account with this email already exists")

    user = User(
        full_name=payload.full_name,
        email=payload.email,
        password_hash=hash_password(payload.password),
        role=payload.role,
    )
    db.add(user)
    try:
        db.flush()
        if user.role == "Student":
            db.add(StudentProfile(user_id=user.id))
        else:
            db.add(
                Provider(
                    user_id=user.id,
                    organization_name=payload.organization_name.strip(),
                    country=payload.country.strip().upper(),
                    official_website=(payload.official_website or "").strip(),
                    is_verified=False,
                )
            )
        db.commit()
        db.refresh(user)
    except IntegrityError as exc:
        db.rollback()
        raise AppError(409, "EMAIL_EXISTS", "An account with this email already exists") from exc
    return public_user(db, user)


@router.post("/login")
def login(payload: LoginInput, request: Request, db: Session = Depends(get_db)):
    key = _rate_key(request, str(payload.email))
    if not _allow_login(key):
        raise AppError(429, "RATE_LIMITED", "Too many login attempts. Try again later.")
    user = db.scalar(select(User).where(User.email == str(payload.email)))
    if user is None or not verify_password(payload.password, user.password_hash):
        _record_failed_login(key)
        raise AppError(401, "INVALID_CREDENTIALS", "Incorrect email or password")
    _clear_login_failures(key)
    return {
        "access_token": create_access_token(user),
        "token_type": "bearer",
        "user": public_user(db, user),
    }


@router.get("/me")
def me(user: User = Depends(require_roles("Student", "Provider", "Admin")), db: Session = Depends(get_db)):
    return public_user(db, user)
