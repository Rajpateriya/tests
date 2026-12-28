from typing import Any, Dict, List, Optional

from motor.motor_asyncio import AsyncIOMotorDatabase

from app.repositories.base import BaseRepository


class ContestRepository(BaseRepository):
    """MongoDB persistence for `contests`."""

    def __init__(self, db: AsyncIOMotorDatabase):
        super().__init__(db, "contests")

    async def list_contests(
        self,
        status: Optional[str] = None,
        skip: int = 0,
        limit: int = 50,
    ) -> List[Dict[str, Any]]:
        query: Dict[str, Any] = {"status": status} if status else {}
        cursor = self.collection.find(query).sort("created_at", -1).skip(skip).limit(limit)
        return await cursor.to_list(length=limit)


class ContestRegistrationRepository(BaseRepository):
    """MongoDB persistence for `contest_registrations` (one record per user per contest)."""

    def __init__(self, db: AsyncIOMotorDatabase):
        super().__init__(db, "contest_registrations")

    async def get_registration(self, contest_id: str, user_id: str) -> Optional[Dict[str, Any]]:
        return await self.collection.find_one({"contest_id": contest_id, "user_id": user_id})

    async def list_for_contest(self, contest_id: str) -> List[Dict[str, Any]]:
        cursor = self.collection.find({"contest_id": contest_id}).sort("registered_at", 1)
        return await cursor.to_list(length=10000)

    async def list_for_user(self, user_id: str) -> List[Dict[str, Any]]:
        cursor = self.collection.find({"user_id": user_id}).sort("registered_at", -1)
        return await cursor.to_list(length=200)

    async def count_for_contest(self, contest_id: str) -> int:
        return await self.collection.count_documents({"contest_id": contest_id})
