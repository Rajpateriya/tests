from datetime import datetime, timezone
from enum import Enum
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field


class EmploymentType(str, Enum):
    INTERNSHIP = "INTERNSHIP"
    FULL_TIME = "FULL_TIME"
    PART_TIME = "PART_TIME"


class WorkMode(str, Enum):
    REMOTE = "REMOTE"
    HYBRID = "HYBRID"
    ON_SITE = "ON_SITE"


class JobStatus(str, Enum):
    ACTIVE = "ACTIVE"
    PAUSED = "PAUSED"
    CLOSED = "CLOSED"


class ApplicationStatus(str, Enum):
    NEW = "NEW"
    SHORTLISTED = "SHORTLISTED"
    INTERVIEW = "INTERVIEW"
    SELECTED = "SELECTED"
    REJECTED = "REJECTED"


# First launch opening — seeded automatically once when `job_openings` is empty.
INITIAL_SALES_INTERN_JOB_ID = "job-sales-bd-intern-whatsapp"


def build_initial_sales_intern_job(now: Optional[datetime] = None) -> Dict[str, Any]:
    ts = now or datetime.now(timezone.utc)
    return {
        "_id": INITIAL_SALES_INTERN_JOB_ID,
        "slug": "sales-business-development-intern-whatsapp-automation",
        "title": "Sales & Business Development Intern – WhatsApp Automation Solutions",
        "department": "Sales & Marketing",
        "employment_type": EmploymentType.INTERNSHIP.value,
        "work_mode": WorkMode.HYBRID.value,
        "work_mode_note": "Remote / Hybrid (subject to final assignment)",
        "duration": "30 Days initially",
        "location": "India (Remote / Hybrid)",
        "openings": 5,
        "compensation": "Performance-Based Stipend",
        "performance_target": "Successfully register 5 clients within 30 days",
        "short_description": (
            "Introduce PrepMagnet's smart WhatsApp Automation Solutions to local businesses, "
            "connect with owners, generate qualified leads, and convert prospects into registered clients."
        ),
        "about_role": (
            "PrepMagnet is looking for enthusiastic, confident, and motivated individuals to join "
            "our sales and business development team.\n\n"
            "Our goal is to introduce smart WhatsApp Automation Solutions to local businesses, helping "
            "them automate customer communication, enquiries, appointment management, and business workflows.\n\n"
            "Interns will identify potential clients, connect with business owners, explain our solutions, "
            "and help acquire new customers."
        ),
        "target_industries": [
            "Doctor clinics and healthcare practices",
            "Hair salons and beauty parlours",
            "Restaurants and cafes",
            "Retail stores",
            "Gyms and fitness centres",
            "Small and medium-sized businesses",
        ],
        "responsibilities": [
            "Identify and research potential business clients.",
            "Approach business owners through calls, WhatsApp, social media, or in-person meetings.",
            "Introduce PrepMagnet's WhatsApp Automation Solutions.",
            "Explain product benefits and business use cases.",
            "Generate qualified leads.",
            "Convert prospects into registered clients.",
            "Maintain accurate sales records and follow-ups.",
        ],
        "eligibility": [
            "Students, graduates, and freshers can apply.",
            "Good communication and convincing skills.",
            "Interest in sales, marketing, and business development.",
            "Basic knowledge of WhatsApp and social media.",
            "Willingness to learn and achieve targets.",
        ],
        "status": JobStatus.ACTIVE.value,
        "featured": True,
        "applications_count": 0,
        "created_by": "system_launch",
        "created_at": ts,
        "updated_at": ts,
    }


class JobOpeningInDB(BaseModel):
    id: str = Field(alias="_id")
    slug: str
    title: str
    department: str
    employment_type: EmploymentType
    work_mode: WorkMode
    work_mode_note: Optional[str] = None
    duration: Optional[str] = None
    location: str
    openings: int = 1
    compensation: str
    performance_target: Optional[str] = None
    short_description: str
    about_role: str
    target_industries: List[str] = Field(default_factory=list)
    responsibilities: List[str] = Field(default_factory=list)
    eligibility: List[str] = Field(default_factory=list)
    status: JobStatus = JobStatus.ACTIVE
    featured: bool = False
    applications_count: int = 0
    created_by: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    model_config = {"populate_by_name": True}
