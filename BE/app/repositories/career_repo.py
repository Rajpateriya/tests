import re
from typing import Any, Dict, List, Optional

from motor.motor_asyncio import AsyncIOMotorDatabase

from app.models.career import ApplicationStatus, JobStatus
from app.repositories.base import BaseRepository


class JobOpeningRepository(BaseRepository):
    """MongoDB persistence for `job_openings`."""

    def __init__(self, db: AsyncIOMotorDatabase):
        super().__init__(db, "job_openings")

    async def list_jobs(
        self,
        active_only: bool = True,
        department: Optional[str] = None,
        employment_type: Optional[str] = None,
        work_mode: Optional[str] = None,
        search: Optional[str] = None,
        skip: int = 0,
        limit: int = 50,
    ) -> List[Dict[str, Any]]:
        query: Dict[str, Any] = {}
        if active_only:
            query["status"] = JobStatus.ACTIVE.value
        if department and department.strip():
            query["department"] = {"$regex": f"^{re.escape(department.strip())}$", "$options": "i"}
        if employment_type and employment_type.strip():
            query["employment_type"] = employment_type.strip().upper()
        if work_mode and work_mode.strip():
            query["work_mode"] = work_mode.strip().upper()
        if search and search.strip():
            rx = {"$regex": re.escape(search.strip()), "$options": "i"}
            query["$or"] = [
                {"title": rx},
                {"department": rx},
                {"location": rx},
                {"short_description": rx},
            ]

        cursor = (
            self.collection.find(query)
            .sort([("featured", -1), ("created_at", -1)])
            .skip(skip)
            .limit(limit)
        )
        return await cursor.to_list(length=limit)

    async def list_active_departments(self) -> List[str]:
        docs = await self.collection.find(
            {"status": JobStatus.ACTIVE.value}, {"department": 1}
        ).to_list(length=500)
        return sorted({d["department"] for d in docs if d.get("department")})

    async def increment_applications(self, job_id: str) -> None:
        await self.collection.update_one(
            {"_id": job_id}, {"$inc": {"applications_count": 1}}
        )


class JobApplicationRepository(BaseRepository):
    """MongoDB persistence for `job_applications`."""

    def __init__(self, db: AsyncIOMotorDatabase):
        super().__init__(db, "job_applications")

    async def find_duplicate(self, job_id: str, email: str) -> Optional[Dict[str, Any]]:
        return await self.collection.find_one(
            {"job_id": job_id, "email": email.lower().strip()}
        )

    @staticmethod
    def _build_query(
        job_id: Optional[str] = None,
        status: Optional[str] = None,
        search: Optional[str] = None,
    ) -> Dict[str, Any]:
        query: Dict[str, Any] = {}
        if job_id:
            query["job_id"] = job_id
        if status:
            query["status"] = status
        if search and search.strip():
            rx = {"$regex": re.escape(search.strip()), "$options": "i"}
            query["$or"] = [
                {"application_number": rx},
                {"full_name": rx},
                {"email": rx},
                {"phone": rx},
                {"city": rx},
                {"job_title": rx},
            ]
        return query

    async def list_applications(
        self,
        job_id: Optional[str] = None,
        status: Optional[str] = None,
        search: Optional[str] = None,
        skip: int = 0,
        limit: int = 50,
    ) -> List[Dict[str, Any]]:
        query = self._build_query(job_id=job_id, status=status, search=search)
        cursor = self.collection.find(query).sort("created_at", -1).skip(skip).limit(limit)
        return await cursor.to_list(length=limit)

    async def count_applications(
        self,
        job_id: Optional[str] = None,
        status: Optional[str] = None,
        search: Optional[str] = None,
    ) -> int:
        query = self._build_query(job_id=job_id, status=status, search=search)
        return await self.collection.count_documents(query)

    async def get_stats(self) -> Dict[str, int]:
        stats = {"total": await self.collection.count_documents({})}
        for st in ApplicationStatus:
            stats[st.value.lower()] = await self.collection.count_documents(
                {"status": st.value}
            )
        return stats
