from __future__ import annotations

import argparse
import getpass
import re

from pydantic import EmailStr, TypeAdapter, ValidationError
from sqlalchemy import select

from .database import SessionLocal, Base, engine
from . import models  # noqa: F401 — register ORM tables.
from .models import User
from .security import hash_password


def main() -> None:
    parser = argparse.ArgumentParser(description="Create the first Smart Scholarships administrator")
    parser.add_argument("--email", required=True, help="Administrator email address")
    parser.add_argument("--name", default="Platform Administrator", help="Administrator display name")
    args = parser.parse_args()
    try:
        email = str(TypeAdapter(EmailStr).validate_python(args.email.strip())).lower()
    except ValidationError:
        parser.error("Enter a valid email address")
    password = getpass.getpass("New admin password: ")
    repeated = getpass.getpass("Repeat password: ")
    if password != repeated:
        parser.error("The passwords do not match")
    if (
        len(password) < 8
        or len(password.encode("utf-8")) > 72
        or not re.search(r"[a-z]", password)
        or not re.search(r"[A-Z]", password)
        or not re.search(r"\d", password)
    ):
        parser.error("Password must have 8+ characters, upper and lower case letters, and a digit")

    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        existing = db.scalar(select(User).where(User.email == email))
        if existing is not None:
            parser.error("That email is already registered; no account was changed")
        admin = User(
            full_name=args.name.strip() or "Platform Administrator",
            email=email,
            password_hash=hash_password(password),
            role="Admin",
        )
        db.add(admin)
        db.commit()
    print(f"Administrator account created for {email}")


if __name__ == "__main__":
    main()
