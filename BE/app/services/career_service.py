import re
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from motor.motor_asyncio import AsyncIOMotorDatabase

from app.core.exceptions import BadRequestException, ConflictException, NotFoundException
from app.core.logging import logger
from app.models.career import (
    ApplicationStatus,
    EmploymentType,
    JobStatus,
    WorkMode,
    build_initial_sales_intern_job,
)
from app.repositories.career_repo import JobApplicationRepository, JobOpeningRepository
from app.schemas.career import (
    CareerMetaOut,
    JobApplicationCreate,
    JobApplicationListResponse,
    JobApplicationOut,
    JobApplicationStatusUpdate,
    JobOpeningCreate,
    JobOpeningOut,
    JobOpeningUpdate,
)
from app.services.notification_service import NotificationService


def _slugify(text: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return slug[:90] or f"job-{uuid.uuid4().hex[:6]}"


async def ensure_initial_career_opening(db: AsyncIOMotorDatabase) -> None:
    """
    Launch requirement: ensure the first Sales & Business Development Intern opening
    is active when `job_openings` is empty (safe and idempotent; never overwrites admin edits).
    """
    try:
        count = await db.job_openings.count_documents({})
        if count == 0:
            await db.job_openings.insert_one(build_initial_sales_intern_job())
            logger.info("Activated initial career opening: Sales & Business Development Intern.")
    except Exception as exc:
        logger.warning(f"Could not ensure initial career opening: {exc}")


class CareerService:
    """Careers & Recruitment business logic — reuses NotificationService & BaseRepository."""

    def __init__(self, db: AsyncIOMotorDatabase):
        self.db = db
        self.job_repo = JobOpeningRepository(db)
        self.app_repo = JobApplicationRepository(db)
        self.notifications = NotificationService(db)

    @staticmethod
    def _job_to_out(doc: Dict[str, Any]) -> JobOpeningOut:
        return JobOpeningOut(
            id=doc["_id"],
            slug=doc.get("slug", doc["_id"]),
            title=doc["title"],
            department=doc["department"],
            employment_type=EmploymentType(doc.get("employment_type", EmploymentType.INTERNSHIP.value)),
            work_mode=WorkMode(doc.get("work_mode", WorkMode.REMOTE.value)),
            work_mode_note=doc.get("work_mode_note"),
            duration=doc.get("duration"),
            location=doc.get("location", "India"),
            openings=int(doc.get("openings", 1)),
            compensation=doc.get("compensation", ""),
            performance_target=doc.get("performance_target"),
            short_description=doc.get("short_description", ""),
            about_role=doc.get("about_role", ""),
            target_industries=doc.get("target_industries", []),
            responsibilities=doc.get("responsibilities", []),
            eligibility=doc.get("eligibility", []),
            status=JobStatus(doc.get("status", JobStatus.ACTIVE.value)),
            featured=bool(doc.get("featured", False)),
            applications_count=int(doc.get("applications_count", 0)),
            created_at=doc["created_at"],
            updated_at=doc["updated_at"],
        )

    @staticmethod
    def _app_to_out(doc: Dict[str, Any]) -> JobApplicationOut:
        return JobApplicationOut(
            id=doc["_id"],
            application_number=doc["application_number"],
            job_id=doc["job_id"],
            job_title=doc["job_title"],
            department=doc.get("department", ""),
            full_name=doc["full_name"],
            email=doc["email"],
            phone=doc["phone"],
            city=doc["city"],
            current_status=doc["current_status"],
            linkedin_url=doc.get("linkedin_url"),
            resume_url=doc.get("resume_url"),
            availability=doc.get("availability"),
            motivation=doc["motivation"],
            status=ApplicationStatus(doc.get("status", ApplicationStatus.NEW.value)),
            admin_note=doc.get("admin_note"),
            user_id=doc.get("user_id"),
            created_at=doc["created_at"],
            updated_at=doc["updated_at"],
        )

    # ── Public ────────────────────────────────────────────────────────────────

    async def get_meta(self) -> CareerMetaOut:
        departments = await self.job_repo.list_active_departments()
        total = await self.job_repo.count({"status": JobStatus.ACTIVE.value})
        return CareerMetaOut(
            departments=departments,
            employment_types=[e.value for e in EmploymentType],
            work_modes=[w.value for w in WorkMode],
            total_active_jobs=total,
        )

    async def list_public_jobs(
        self,
        department: Optional[str] = None,
        employment_type: Optional[str] = None,
        work_mode: Optional[str] = None,
        search: Optional[str] = None,
    ) -> List[JobOpeningOut]:
        docs = await self.job_repo.list_jobs(
            active_only=True,
            department=department,
            employment_type=employment_type,
            work_mode=work_mode,
            search=search,
        )
        return [self._job_to_out(d) for d in docs]

    async def get_job(self, job_id: str, active_only: bool = True) -> JobOpeningOut:
        doc = await self.job_repo.get_by_id(job_id)
        if not doc or (active_only and doc.get("status") != JobStatus.ACTIVE.value):
            raise NotFoundException(f"Job opening '{job_id}' not found.")
        return self._job_to_out(doc)

    async def submit_application(
        self,
        job_id: str,
        req: JobApplicationCreate,
        user_id: Optional[str] = None,
    ) -> JobApplicationOut:
        job = await self.job_repo.get_by_id(job_id)
        if not job:
            raise NotFoundException(f"Job opening '{job_id}' not found.")
        if job.get("status") != JobStatus.ACTIVE.value:
            raise BadRequestException("This position is no longer accepting applications.")

        email_norm = str(req.email).lower().strip()
        if await self.app_repo.find_duplicate(job_id, email_norm):
            raise ConflictException(
                "You have already applied for this role with this email address."
            )

        now = datetime.now(timezone.utc)
        app_id = str(uuid.uuid4())
        doc = {
            "_id": app_id,
            "application_number": f"APP-{str(uuid.uuid4().int)[:6]}",
            "job_id": job_id,
            "job_title": job["title"],
            "department": job.get("department", ""),
            "full_name": req.full_name,
            "email": email_norm,
            "phone": req.phone,
            "city": req.city,
            "current_status": req.current_status,
            "linkedin_url": req.linkedin_url,
            "resume_url": req.resume_url,
            "availability": (req.availability or "Immediate").strip(),
            "motivation": req.motivation,
            "status": ApplicationStatus.NEW.value,
            "admin_note": None,
            "user_id": user_id,
            "created_at": now,
            "updated_at": now,
        }
        await self.app_repo.insert(doc)
        await self.job_repo.increment_applications(job_id)

        try:
            await self.notifications.notify_admins(
                "JOB_APPLICATION",
                title=f"New application {doc['application_number']}",
                message=f"{doc['full_name']} ({doc['city']}) applied for {job['title']}.",
            )
        except Exception as exc:
            logger.warning(f"Could not notify admins for application {app_id}: {exc}")

        return self._app_to_out(doc)

    # ── Admin ─────────────────────────────────────────────────────────────────

    async def list_all_jobs_admin(self) -> List[JobOpeningOut]:
        docs = await self.job_repo.list_jobs(active_only=False, limit=200)
        return [self._job_to_out(d) for d in docs]

    async def create_job(self, req: JobOpeningCreate, admin_id: str) -> JobOpeningOut:
        now = datetime.now(timezone.utc)
        job_id = f"job-{uuid.uuid4().hex[:10]}"
        doc = {
            "_id": job_id,
            "slug": _slugify(req.title),
            "title": req.title.strip(),
            "department": req.department.strip(),
            "employment_type": req.employment_type.value,
            "work_mode": req.work_mode.value,
            "work_mode_note": req.work_mode_note.strip() if req.work_mode_note else None,
            "duration": req.duration.strip() if req.duration else None,
            "location": req.location.strip(),
            "openings": int(req.openings),
            "compensation": req.compensation.strip(),
            "performance_target": req.performance_target.strip() if req.performance_target else None,
            "short_description": req.short_description.strip(),
            "about_role": req.about_role.strip(),
            "target_industries": [i.strip() for i in req.target_industries if i.strip()],
            "responsibilities": [r.strip() for r in req.responsibilities if r.strip()],
            "eligibility": [e.strip() for e in req.eligibility if e.strip()],
            "status": req.status.value,
            "featured": bool(req.featured),
            "applications_count": 0,
            "created_by": admin_id,
            "created_at": now,
            "updated_at": now,
        }
        await self.job_repo.insert(doc)
        return self._job_to_out(doc)

    async def update_job(self, job_id: str, req: JobOpeningUpdate) -> JobOpeningOut:
        if not await self.job_repo.get_by_id(job_id):
            raise NotFoundException(f"Job opening '{job_id}' not found.")
        changes = req.model_dump(exclude_none=True)
        for enum_key in ("employment_type", "work_mode", "status"):
            if enum_key in changes:
                changes[enum_key] = changes[enum_key].value
        if "title" in changes:
            changes["title"] = changes["title"].strip()
            changes["slug"] = _slugify(changes["title"])
        changes["updated_at"] = datetime.now(timezone.utc)
        updated = await self.job_repo.update(job_id, changes)
        return self._job_to_out(updated)

    async def delete_job(self, job_id: str) -> None:
        if not await self.job_repo.delete(job_id):
            raise NotFoundException(f"Job opening '{job_id}' not found.")

    async def list_applications_admin(
        self,
        job_id: Optional[str] = None,
        status: Optional[str] = None,
        search: Optional[str] = None,
        skip: int = 0,
        limit: int = 50,
    ) -> JobApplicationListResponse:
        docs = await self.app_repo.list_applications(
            job_id=job_id, status=status, search=search, skip=skip, limit=limit
        )
        total = await self.app_repo.count_applications(
            job_id=job_id, status=status, search=search
        )
        stats = await self.app_repo.get_stats()
        return JobApplicationListResponse(
            items=[self._app_to_out(d) for d in docs],
            total=total,
            stats=stats,
        )

    async def update_application_status(
        self, application_id: str, req: JobApplicationStatusUpdate
    ) -> JobApplicationOut:
        if not await self.app_repo.get_by_id(application_id):
            raise NotFoundException(f"Application '{application_id}' not found.")
        updated = await self.app_repo.update(
            application_id,
            {
                "status": req.status.value,
                "admin_note": req.admin_note.strip() if req.admin_note else None,
                "updated_at": datetime.now(timezone.utc),
            },
        )
        return self._app_to_out(updated)
