from __future__ import annotations

from datetime import datetime
from typing import Literal
from urllib.parse import urlsplit

from pydantic import BaseModel, EmailStr, Field, field_validator

Role = Literal["Student", "Provider"]
Degree = Literal["Bachelor", "Master", "PhD"]
Funding = Literal["Full", "Partial"]
ApplicationStatus = Literal["Pending", "Shortlisted", "Accepted", "Rejected"]
ReviewStatus = Literal["Approved", "Rejected"]


class RegisterInput(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=1, max_length=1024)
    role: Role
    organization_name: str | None = Field(default=None, max_length=160)
    country: str | None = Field(default=None, min_length=2, max_length=8)
    official_website: str | None = Field(default="", max_length=500)

    @field_validator("full_name")
    @classmethod
    def clean_name(cls, value: str) -> str:
        value = value.strip()
        if len(value) < 2:
            raise ValueError("Enter a full name")
        return value

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()

    @field_validator("official_website")
    @classmethod
    def validate_website(cls, value: str | None) -> str | None:
        value = (value or "").strip()
        if value:
            parsed = urlsplit(value)
            if parsed.scheme not in {"http", "https"} or not parsed.netloc:
                raise ValueError("Website must start with http:// or https://")
        return value


class LoginInput(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=72)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()


class StudentProfileInput(BaseModel):
    degree_level: Degree
    major: str = Field(min_length=1, max_length=60)
    gpa: float = Field(ge=0, le=4)
    english_score: float | None = Field(default=None, ge=0, le=9)
    skills: list[str] = Field(default_factory=list, max_length=30)

    @field_validator("major")
    @classmethod
    def clean_major(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Major is required")
        return value

    @field_validator("skills")
    @classmethod
    def clean_skills(cls, values: list[str]) -> list[str]:
        return list(dict.fromkeys(skill.strip()[:100] for skill in values if skill.strip()))


class ScholarshipCreate(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    country: str = Field(min_length=2, max_length=8)
    target_degree: Degree
    required_major: str = Field(min_length=1, max_length=60)
    min_gpa: float = Field(ge=0, le=4)
    funding_type: Funding
    funding_percentage: float | None = Field(default=None, ge=0, le=100)
    description: str = Field(default="", max_length=12000)
    requirements_text: str = Field(min_length=1, max_length=12000)
    deadline: datetime

    @field_validator("title", "country", "required_major", "requirements_text")
    @classmethod
    def trim_required_text(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("This field cannot be empty")
        return value


class ScholarshipUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=3, max_length=200)
    country: str | None = Field(default=None, min_length=2, max_length=8)
    target_degree: Degree | None = None
    required_major: str | None = Field(default=None, min_length=1, max_length=60)
    min_gpa: float | None = Field(default=None, ge=0, le=4)
    funding_type: Funding | None = None
    funding_percentage: float | None = Field(default=None, ge=0, le=100)
    description: str | None = Field(default=None, max_length=12000)
    requirements_text: str | None = Field(default=None, min_length=1, max_length=12000)
    deadline: datetime | None = None
    is_active: bool | None = None

    @field_validator("title", "country", "required_major", "requirements_text")
    @classmethod
    def trim_optional_text(cls, value: str | None) -> str | None:
        if value is None:
            return None
        value = value.strip()
        if not value:
            raise ValueError("This field cannot be empty")
        return value


class ApplicationInput(BaseModel):
    scholarship_id: int = Field(gt=0)
    statement_of_purpose: str = Field(min_length=50, max_length=2000)

    @field_validator("statement_of_purpose")
    @classmethod
    def clean_statement(cls, value: str) -> str:
        value = value.strip()
        if len(value) < 50:
            raise ValueError("Statement of purpose must be at least 50 characters")
        return value


class ApplicationStatusInput(BaseModel):
    status: ApplicationStatus


class ProviderVerificationInput(BaseModel):
    is_verified: bool


class ScholarshipReviewInput(BaseModel):
    review_status: ReviewStatus
