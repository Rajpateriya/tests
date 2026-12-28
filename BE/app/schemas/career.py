import re
from datetime import datetime
from typing import Dict, List, Optional
from urllib.parse import urlparse

from pydantic import BaseModel, EmailStr, Field, field_validator

from app.models.career import ApplicationStatus, EmploymentType, JobStatus, WorkMode

_PHONE_DIGITS_RE = re.compile(r"\D+")


def _normalize_optional_url(value: Optional[str]) -> Optional[str]:
    if value is None:
        return None
    cleaned = value.strip()
    if not cleaned:
        return None
    if not re.match(r"^https?://", cleaned, re.IGNORECASE):
        cleaned = f"https://{cleaned}"
    parsed = urlparse(cleaned)
    if parsed.scheme not in ("http", "https") or not parsed.netloc or "." not in parsed.netloc:
        raise ValueError("Please enter a valid URL (e.g. https://linkedin.com/in/yourprofile)")
    return cleaned


class JobOpeningCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=160)
    department: str = Field(..., min_length=2, max_length=80)
    employment_type: EmploymentType = EmploymentType.INTERNSHIP
    work_mode: WorkMode = WorkMode.REMOTE
    work_mode_note: Optional[str] = Field(default=None, max_length=140)
    duration: Optional[str] = Field(default=None, max_length=80)
    location: str = Field(..., min_length=2, max_length=120)
    openings: int = Field(default=1, ge=1, le=500)
    compensation: str = Field(..., min_length=2, max_length=120)
    performance_target: Optional[str] = Field(default=None, max_length=200)
    short_description: str = Field(..., min_length=10, max_length=400)
    about_role: str = Field(..., min_length=10, max_length=4000)
    target_industries: List[str] = Field(default_factory=list)
    responsibilities: List[str] = Field(default_factory=list)
    eligibility: List[str] = Field(default_factory=list)
    status: JobStatus = JobStatus.ACTIVE
    featured: bool = False


class JobOpeningUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=3, max_length=160)
    department: Optional[str] = Field(default=None, min_length=2, max_length=80)
    employment_type: Optional[EmploymentType] = None
    work_mode: Optional[WorkMode] = None
    work_mode_note: Optional[str] = Field(default=None, max_length=140)
    duration: Optional[str] = Field(default=None, max_length=80)
    location: Optional[str] = Field(default=None, min_length=2, max_length=120)
    openings: Optional[int] = Field(default=None, ge=1, le=500)
    compensation: Optional[str] = Field(default=None, min_length=2, max_length=120)
    performance_target: Optional[str] = Field(default=None, max_length=200)
    short_description: Optional[str] = Field(default=None, min_length=10, max_length=400)
    about_role: Optional[str] = Field(default=None, min_length=10, max_length=4000)
    target_industries: Optional[List[str]] = None
    responsibilities: Optional[List[str]] = None
    eligibility: Optional[List[str]] = None
    status: Optional[JobStatus] = None
    featured: Optional[bool] = None


class JobOpeningOut(BaseModel):
    id: str
    slug: str
    title: str
    department: str
    employment_type: EmploymentType
    work_mode: WorkMode
    work_mode_note: Optional[str] = None
    duration: Optional[str] = None
    location: str
    openings: int
    compensation: str
    performance_target: Optional[str] = None
    short_description: str
    about_role: str
    target_industries: List[str] = Field(default_factory=list)
    responsibilities: List[str] = Field(default_factory=list)
    eligibility: List[str] = Field(default_factory=list)
    status: JobStatus
    featured: bool = False
    applications_count: int = 0
    created_at: datetime
    updated_at: datetime


class JobApplicationCreate(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    phone: str = Field(..., min_length=10, max_length=20)
    city: str = Field(..., min_length=2, max_length=100)
    current_status: str = Field(..., min_length=2, max_length=100)  # e.g. Student, Graduate, Fresher
    linkedin_url: Optional[str] = Field(default=None, max_length=255)
    resume_url: Optional[str] = Field(default=None, max_length=255)
    availability: Optional[str] = Field(default="Immediate", max_length=80)
    motivation: str = Field(..., min_length=10, max_length=2000)

    @field_validator("full_name", "city", "current_status", "motivation")
    @classmethod
    def strip_text(cls, v: str) -> str:
        s = v.strip()
        if not s:
            raise ValueError("This field cannot be blank.")
        return s

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: str) -> str:
        cleaned = v.strip()
        digits = _PHONE_DIGITS_RE.sub("", cleaned)
        if len(digits) < 10 or len(digits) > 15:
            raise ValueError("Phone number must contain between 10 and 15 digits.")
        return f"+{digits}" if cleaned.startswith("+") else digits

    @field_validator("linkedin_url", "resume_url")
    @classmethod
    def validate_optional_urls(cls, v: Optional[str]) -> Optional[str]:
        return _normalize_optional_url(v)


class JobApplicationOut(BaseModel):
    id: str
    application_number: str
    job_id: str
    job_title: str
    department: str
    full_name: str
    email: str
    phone: str
    city: str
    current_status: str
    linkedin_url: Optional[str] = None
    resume_url: Optional[str] = None
    availability: Optional[str] = None
    motivation: str
    status: ApplicationStatus
    admin_note: Optional[str] = None
    user_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class JobApplicationStatusUpdate(BaseModel):
    status: ApplicationStatus
    admin_note: Optional[str] = Field(default=None, max_length=1000)


class JobApplicationListResponse(BaseModel):
    items: List[JobApplicationOut]
    total: int
    stats: Dict[str, int]


class CareerMetaOut(BaseModel):
    departments: List[str]
    employment_types: List[str]
    work_modes: List[str]
    total_active_jobs: int
