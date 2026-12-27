import re
from typing import Any, Dict, List, Optional

from motor.motor_asyncio import AsyncIOMotorDatabase

from app.models.onboarding import OnboardingPaymentStatus
from app.repositories.base import BaseRepository


class OnboardingRepository(BaseRepository):
    """MongoDB persistence for generic `partner_onboardings` across all categories."""

    def __init__(self, db: AsyncIOMotorDatabase):
        super().__init__(db, "partner_onboardings")

    @staticmethod
    def _build_query(
        category_slug: Optional[str] = None,
        payment_status: Optional[str] = None,
        search: Optional[str] = None,
    ) -> Dict[str, Any]:
        query: Dict[str, Any] = {}
        if category_slug:
            query["category_slug"] = category_slug
        if payment_status:
            query["payment_status"] = payment_status
        if search and search.strip():
            pattern = re.escape(search.strip())
            query["$or"] = [
                {"onboarding_number": {"$regex": pattern, "$options": "i"}},
                {"data.name": {"$regex": pattern, "$options": "i"}},
                {"data.email": {"$regex": pattern, "$options": "i"}},
                {"data.phone": {"$regex": pattern, "$options": "i"}},
                {"data.business_name": {"$regex": pattern, "$options": "i"}},
                {"data.city": {"$regex": pattern, "$options": "i"}},
            ]
        return query

    async def list_submissions(
        self,
        category_slug: Optional[str] = None,
        payment_status: Optional[str] = None,
        search: Optional[str] = None,
        skip: int = 0,
        limit: int = 50,
    ) -> List[Dict[str, Any]]:
        query = self._build_query(category_slug, payment_status, search)
        cursor = self.collection.find(query).sort("created_at", -1).skip(skip).limit(limit)
        return await cursor.to_list(length=limit)

    async def count_submissions(
        self,
        category_slug: Optional[str] = None,
        payment_status: Optional[str] = None,
        search: Optional[str] = None,
    ) -> int:
        query = self._build_query(category_slug, payment_status, search)
        return await self.collection.count_documents(query)

    async def get_stats(self) -> Dict[str, Any]:
        total = await self.collection.count_documents({})
        paid = await self.collection.count_documents(
            {"payment_status": OnboardingPaymentStatus.PAYMENT_DONE.value}
        )
        pending = await self.collection.count_documents(
            {
                "payment_status": {
                    "$in": [
                        OnboardingPaymentStatus.PENDING.value,
                        OnboardingPaymentStatus.ORDER_CREATED.value,
                    ]
                }
            }
        )
        failed = await self.collection.count_documents(
            {"payment_status": OnboardingPaymentStatus.FAILED.value}
        )

        # Count by category using a simple, mock-safe scan for small admin stats
        by_category: Dict[str, int] = {}
        docs = await self.collection.find({}, {"category_slug": 1}).to_list(length=10000)
        for d in docs:
            slug = d.get("category_slug", "unknown")
            by_category[slug] = by_category.get(slug, 0) + 1

        return {
            "total": total,
            "payment_done": paid,
            "pending": pending,
            "failed": failed,
            "by_category": by_category,
        }
