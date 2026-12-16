from __future__ import annotations

import os

from dotenv import load_dotenv

load_dotenv()


def _bool_env(name: str, default: bool) -> bool:
    return os.getenv(name, str(default)).strip().lower() in {"1", "true", "yes", "on"}


APP_ENV = os.getenv("APP_ENV", "development").strip().lower()
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./data/scholarships.db").strip()
SECRET_KEY = os.getenv("SECRET_KEY", "dev-only-change-this-secret-before-deployment")
ACCESS_TOKEN_HOURS = max(1, int(os.getenv("ACCESS_TOKEN_HOURS", "8")))
SEED_DEMO_DATA = _bool_env("SEED_DEMO_DATA", APP_ENV == "development")
UPLOAD_DIR = os.getenv("UPLOAD_DIR", "./data/uploads")
MAX_CV_BYTES = 5 * 1024 * 1024
CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS", "http://localhost:8080,http://127.0.0.1:5500"
    ).split(",")
    if origin.strip()
]
RATE_LIMIT_ATTEMPTS = max(3, int(os.getenv("LOGIN_RATE_LIMIT_ATTEMPTS", "8")))
RATE_LIMIT_SECONDS = max(60, int(os.getenv("LOGIN_RATE_LIMIT_SECONDS", "900")))
