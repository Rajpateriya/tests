from typing import List, Optional

from fastapi import APIRouter, Depends, Query, status
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.api.v1.deps import get_optional_current_user, require_admin
from app.core.rate_limiter import check_rate_limit
from app.db.mongodb import get_db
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
from app.schemas.common import APIResponse
from app.schemas.user import UserResponse
from app.services.career_service import CareerService

router = APIRouter(
    prefix="/careers",
    tags=["Careers & Recruitment"],
    dependencies=[Depends(check_rate_limit)],
)


@router.get("/meta", response_model=APIResponse[CareerMetaOut])
async def get_career_meta(db: AsyncIOMotorDatabase = Depends(get_db)):
    """Public: dynamic department, employment type, and work mode filters."""
    meta = await CareerService(db).get_meta()
    return APIResponse(success=True, message="Career metadata fetched", data=meta)


@router.get("/jobs", response_model=APIResponse[List[JobOpeningOut]])
async def list_public_jobs(
    department: Optional[str] = Query(None, max_length=80),
    employment_type: Optional[str] = Query(None, pattern="^(INTERNSHIP|FULL_TIME|PART_TIME)$"),
    work_mode: Optional[str] = Query(None, pattern="^(REMOTE|HYBRID|ON_SITE)$"),
    search: Optional[str] = Query(None, max_length=120),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """Public: active job & internship openings with filter support."""
    jobs = await CareerService(db).list_public_jobs(
        department=department,
        employment_type=employment_type,
        work_mode=work_mode,
        search=search,
    )
    return APIResponse(success=True, message=f"Found {len(jobs)} open position(s)", data=jobs)


@router.get("/jobs/{job_id}", response_model=APIResponse[JobOpeningOut])
async def get_public_job(job_id: str, db: AsyncIOMotorDatabase = Depends(get_db)):
    """Public: full details for an active job opening."""
    job = await CareerService(db).get_job(job_id, active_only=True)
    return APIResponse(success=True, message="Job opening fetched", data=job)


@router.post(
    "/jobs/{job_id}/apply",
    response_model=APIResponse[JobApplicationOut],
    status_code=status.HTTP_201_CREATED,
)
async def apply_for_job(
    job_id: str,
    req: JobApplicationCreate,
    current_user: Optional[UserResponse] = Depends(get_optional_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """Public: submit a job or internship application directly."""
    app_out = await CareerService(db).submit_application(
        job_id=job_id,
        req=req,
        user_id=current_user.id if current_user else None,
    )
    return APIResponse(
        success=True,
        message=f"Application submitted! Reference ID: {app_out.application_number}",
        data=app_out,
    )


# ── Admin Management ──────────────────────────────────────────────────────────

@router.get("/admin/jobs", response_model=APIResponse[List[JobOpeningOut]])
async def list_all_jobs_admin(
    admin: UserResponse = Depends(require_admin),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """Admin: list every job opening (active, paused, closed)."""
    jobs = await CareerService(db).list_all_jobs_admin()
    return APIResponse(success=True, message=f"{len(jobs)} job opening(s)", data=jobs)


@router.post(
    "/admin/jobs",
    response_model=APIResponse[JobOpeningOut],
    status_code=status.HTTP_201_CREATED,
)
async def create_job_admin(
    req: JobOpeningCreate,
    admin: UserResponse = Depends(require_admin),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """Admin: publish a new job or internship opening."""
    job = await CareerService(db).create_job(req, admin_id=admin.id)
    return APIResponse(success=True, message=f"Published '{job.title}'", data=job)


@router.put("/admin/jobs/{job_id}", response_model=APIResponse[JobOpeningOut])
async def update_job_admin(
    job_id: str,
    req: JobOpeningUpdate,
    admin: UserResponse = Depends(require_admin),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """Admin: edit, pause, or close a job opening."""
    job = await CareerService(db).update_job(job_id, req)
    return APIResponse(success=True, message="Job opening updated", data=job)


@router.delete("/admin/jobs/{job_id}", response_model=APIResponse[dict])
async def delete_job_admin(
    job_id: str,
    admin: UserResponse = Depends(require_admin),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """Admin: permanently delete a job opening."""
    await CareerService(db).delete_job(job_id)
    return APIResponse(success=True, message="Job opening deleted", data={"deleted": True})


@router.get("/admin/applications", response_model=APIResponse[JobApplicationListResponse])
async def list_applications_admin(
    job_id: Optional[str] = Query(None),
    status_filter: Optional[str] = Query(
        None,
        alias="status",
        pattern="^(NEW|SHORTLISTED|INTERVIEW|SELECTED|REJECTED)$",
    ),
    search: Optional[str] = Query(None, max_length=120),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    admin: UserResponse = Depends(require_admin),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """Admin: review submitted applications with filters and pipeline stats."""
    res = await CareerService(db).list_applications_admin(
        job_id=job_id, status=status_filter, search=search, skip=skip, limit=limit
    )
    return APIResponse(success=True, message=f"Found {res.total} application(s)", data=res)


@router.put(
    "/admin/applications/{application_id}/status",
    response_model=APIResponse[JobApplicationOut],
)
async def update_application_status_admin(
    application_id: str,
    req: JobApplicationStatusUpdate,
    admin: UserResponse = Depends(require_admin),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """Admin: move an application through the hiring pipeline."""
    res = await CareerService(db).update_application_status(application_id, req)
    return APIResponse(
        success=True,
        message=f"Application {res.application_number} updated to {res.status.value}",
        data=res,
    )
