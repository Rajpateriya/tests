import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple

from motor.motor_asyncio import AsyncIOMotorDatabase

from app.core.config import settings
from app.core.exceptions import (
    BadRequestException,
    ConflictException,
    NotFoundException,
    UnauthorizedException,
)
from app.core.logging import logger
from app.core.razorpay import (
    create_razorpay_order,
    record_order_in_db,
    record_payment_in_db,
    verify_razorpay_signature,
)
from app.models.attempt import AttemptStatus
from app.models.contest import (
    CONSOLATION_PREP_COINS,
    DEFAULT_CONTEST_INSTRUCTIONS,
    PRIZE_TIERS,
    TOTAL_CASH_PRIZE_POOL,
    ContestStatus,
    RewardType,
    resolve_reward_for_rank,
)
from app.repositories.contest_repo import (
    ContestRegistrationRepository,
    ContestRepository,
)
from app.repositories.course_repo import CourseRepository
from app.repositories.user_repo import UserRepository
from app.schemas.contest import (
    ContestCreateRequest,
    ContestOrderResponse,
    ContestOut,
    ContestRankMapOut,
    ContestRegistrationOut,
    ContestRewardDistributionOut,
    ContestUpdateRequest,
    ContestVerifyPaymentRequest,
    LinkedCourseSummaryOut,
    MyContestDashboardItemOut,
    PrizeTierOut,
    RankMapEntryOut,
    TierSummaryOut,
)
from app.services.notification_service import NotificationService


class ContestService:
    """
    Isolated, reusable Contest & Live Rank Map service.
    Reuses existing CourseRepository, UserRepository (PrepCoins wallet),
    Razorpay core, and NotificationService with zero conflicts.
    """

    def __init__(self, db: AsyncIOMotorDatabase):
        self.db = db
        self.contest_repo = ContestRepository(db)
        self.reg_repo = ContestRegistrationRepository(db)
        self.course_repo = CourseRepository(db)
        self.user_repo = UserRepository(db)
        self.notifications = NotificationService(db)

    # ── Helpers ───────────────────────────────────────────────────────────────

    async def _require_contest(self, contest_id: str) -> Dict[str, Any]:
        doc = await self.contest_repo.get_by_id(contest_id)
        if not doc:
            raise NotFoundException(f"Contest '{contest_id}' not found.")
        return doc

    async def _resolve_linked_course(
        self, course_id: Optional[str], user_doc: Optional[Dict[str, Any]]
    ) -> Optional[LinkedCourseSummaryOut]:
        if not course_id:
            return None
        course = await self.course_repo.get_by_id(course_id)
        if not course:
            return None
        subjects_raw = course.get("subjects", [])
        subjects = [
            s if isinstance(s, str) else s.get("subject_name", "General")
            for s in subjects_raw
        ]
        is_enrolled = False
        if user_doc:
            enrolled = user_doc.get("profile", {}).get("enrolled_courses", [])
            is_enrolled = any(
                (e.get("course_id") if isinstance(e, dict) else getattr(e, "course_id", None)) == course_id
                for e in enrolled
            )
        return LinkedCourseSummaryOut(
            id=course["_id"],
            title=course.get("title", "Course"),
            target_exam=course.get("target_exam", ""),
            tagline=course.get("tagline", ""),
            total_quizzes=len(course.get("quizzes", [])),
            subjects=subjects,
            is_enrolled=is_enrolled,
        )

    async def _compute_rank_entries(
        self,
        contest: Dict[str, Any],
        current_user_id: Optional[str] = None,
    ) -> Tuple[List[RankMapEntryOut], int]:
        """
        Compute live rank map strictly across users REGISTERED for this contest.
        Scoring pulls each registrant's best COMPLETED attempt on the contest's test_id
        (or any quiz test inside the linked course if test_id is omitted).
        """
        contest_id = contest["_id"]
        registrations = await self.reg_repo.list_for_contest(contest_id)
        if not registrations:
            return [], 0

        user_ids = [r["user_id"] for r in registrations]

        eligible_test_ids: List[str] = []
        if contest.get("test_id"):
            eligible_test_ids.append(contest["test_id"])
        elif contest.get("course_id"):
            course = await self.course_repo.get_by_id(contest["course_id"])
            if course:
                eligible_test_ids = [
                    q.get("id") for q in course.get("quizzes", []) if q.get("id")
                ]

        best_by_user: Dict[str, Dict[str, Any]] = {}
        if eligible_test_ids:
            attempts = await self.db.attempts.find(
                {
                    "user_id": {"$in": user_ids},
                    "test_id": {"$in": eligible_test_ids},
                    "status": AttemptStatus.COMPLETED.value,
                }
            ).to_list(length=50000)

            for att in attempts:
                uid = att["user_id"]
                candidate_key = (
                    float(att.get("total_score", 0.0)),
                    float(att.get("accuracy_percentage", 0.0)),
                    -int(att.get("total_time_taken_seconds", 0)),
                )
                prev = best_by_user.get(uid)
                if prev is None:
                    best_by_user[uid] = att
                else:
                    prev_key = (
                        float(prev.get("total_score", 0.0)),
                        float(prev.get("accuracy_percentage", 0.0)),
                        -int(prev.get("total_time_taken_seconds", 0)),
                    )
                    if candidate_key > prev_key:
                        best_by_user[uid] = att

        rows: List[Dict[str, Any]] = []
        total_attempted = 0
        for reg in registrations:
            uid = reg["user_id"]
            att = best_by_user.get(uid)
            has_attempted = att is not None
            if has_attempted:
                total_attempted += 1
            rows.append(
                {
                    "reg": reg,
                    "user_id": uid,
                    "user_name": reg.get("user_name") or "Aspirant",
                    "score": round(float(att.get("total_score", 0.0)), 2) if att else 0.0,
                    "max_score": round(float(att.get("max_possible_score", 0.0)), 2) if att else 0.0,
                    "accuracy_percentage": round(float(att.get("accuracy_percentage", 0.0)), 2) if att else 0.0,
                    "time_taken_seconds": int(att.get("total_time_taken_seconds", 0)) if att else 0,
                    "has_attempted": has_attempted,
                    "registered_at": reg.get("registered_at"),
                }
            )

        def _sort_key(item: Dict[str, Any]):
            reg_ts = item["registered_at"].timestamp() if isinstance(item["registered_at"], datetime) else 0.0
            return (
                0 if item["has_attempted"] else 1,
                -item["score"],
                -item["accuracy_percentage"],
                item["time_taken_seconds"] if item["has_attempted"] else float("inf"),
                reg_ts,
            )

        rows.sort(key=_sort_key)

        entries: List[RankMapEntryOut] = []
        for idx, item in enumerate(rows, start=1):
            reward = resolve_reward_for_rank(idx)
            reg = item["reg"]
            entries.append(
                RankMapEntryOut(
                    rank=idx,
                    user_id=item["user_id"],
                    user_name=item["user_name"],
                    score=item["score"],
                    max_score=item["max_score"],
                    accuracy_percentage=item["accuracy_percentage"],
                    time_taken_seconds=item["time_taken_seconds"],
                    has_attempted=item["has_attempted"],
                    tier=reward["tier"],
                    reward_type=reward["reward_type"],
                    reward_amount=reward["reward_amount"],
                    reward_label=reward["reward_label"],
                    reward_credited=bool(reg.get("reward_credited", False)),
                    is_current_user=(current_user_id is not None and item["user_id"] == current_user_id),
                    registered_at=item["registered_at"],
                )
            )
        return entries, total_attempted

    async def _to_contest_out(
        self,
        doc: Dict[str, Any],
        user_id: Optional[str] = None,
        user_doc: Optional[Dict[str, Any]] = None,
    ) -> ContestOut:
        entries, total_attempted = await self._compute_rank_entries(doc, current_user_id=user_id)
        my_entry = next((e for e in entries if e.is_current_user), None)
        linked_course = await self._resolve_linked_course(doc.get("course_id"), user_doc)

        return ContestOut(
            id=doc["_id"],
            title=doc["title"],
            tagline=doc.get("tagline", ""),
            description=doc.get("description", ""),
            status=ContestStatus(doc.get("status", ContestStatus.LIVE.value)),
            course_id=doc.get("course_id"),
            test_id=doc.get("test_id"),
            entry_fee_rupees=int(doc.get("entry_fee_rupees", 0)),
            instructions=doc.get("instructions") or list(DEFAULT_CONTEST_INSTRUCTIONS),
            prize_tiers=[PrizeTierOut(**t) for t in PRIZE_TIERS],
            total_cash_prize_pool=TOTAL_CASH_PRIZE_POOL,
            consolation_prep_coins=CONSOLATION_PREP_COINS,
            registered_count=len(entries),
            live_participants_count=total_attempted,
            is_registered=my_entry is not None,
            user_rank=my_entry.rank if my_entry else None,
            user_score=my_entry.score if my_entry else None,
            user_reward_label=my_entry.reward_label if my_entry else None,
            linked_course=linked_course,
            rewards_distributed=bool(doc.get("rewards_distributed", False)),
            rewards_distributed_at=doc.get("rewards_distributed_at"),
            start_time=doc.get("start_time"),
            end_time=doc.get("end_time"),
            created_at=doc["created_at"],
            updated_at=doc["updated_at"],
        )

    async def _finalize_registration(
        self,
        contest: Dict[str, Any],
        user_id: str,
        order_id: Optional[str] = None,
        payment_id: Optional[str] = None,
        amount_paid: float = 0.0,
    ) -> ContestRegistrationOut:
        contest_id = contest["_id"]
        existing = await self.reg_repo.get_registration(contest_id, user_id)
        if existing:
            return ContestRegistrationOut(
                id=existing["_id"],
                contest_id=contest_id,
                user_id=user_id,
                user_name=existing.get("user_name", "Aspirant"),
                user_email=existing.get("user_email", ""),
                status="REGISTERED",
                payment_id=existing.get("payment_id"),
                order_id=existing.get("order_id"),
                amount_paid=float(existing.get("amount_paid", 0.0)),
                reward_credited=bool(existing.get("reward_credited", False)),
                reward_type=existing.get("reward_type"),
                reward_amount=existing.get("reward_amount"),
                redirect_path=f"/contest/{contest_id}",
                registered_at=existing["registered_at"],
            )

        user = await self.user_repo.get_by_id(user_id)
        if not user:
            raise NotFoundException("User not found.")

        now = datetime.now(timezone.utc)
        reg_doc = {
            "_id": str(uuid.uuid4()),
            "contest_id": contest_id,
            "user_id": user_id,
            "user_name": user.get("full_name", "Aspirant"),
            "user_email": user.get("email", ""),
            "status": "REGISTERED",
            "payment_id": payment_id,
            "order_id": order_id,
            "amount_paid": amount_paid,
            "reward_credited": False,
            "reward_type": None,
            "reward_amount": None,
            "registered_at": now,
        }
        await self.reg_repo.insert(reg_doc)

        course_id = contest.get("course_id")
        if course_id:
            course = await self.course_repo.get_by_id(course_id)
            if course:
                already_enrolled = any(
                    (e.get("course_id") if isinstance(e, dict) else getattr(e, "course_id", None)) == course_id
                    for e in user.get("profile", {}).get("enrolled_courses", [])
                )
                if not already_enrolled:
                    await self.user_repo.add_enrolled_course(
                        user_id,
                        {
                            "course_id": course["_id"],
                            "course_title": course.get("title", "Contest Course"),
                            "target_exam": course.get("target_exam", "All Exams"),
                            "tagline": course.get("tagline", ""),
                            "thumbnail_icon": course.get("thumbnail_icon", "TrophyIcon"),
                            "enrolled_at": now.isoformat(),
                            "amount_paid": amount_paid,
                            "payment_id": payment_id or f"contest_{contest_id}",
                            "order_id": order_id or f"order_contest_{contest_id}",
                            "status": "ACTIVE",
                        },
                    )
                    await self.db.courses.update_one(
                        {"_id": course["_id"]},
                        {"$inc": {"enrolled_count": 1}},
                    )

        try:
            await self.notifications.notify_user(
                user_id,
                "CONTEST_REGISTERED",
                title=f"Registered for {contest['title']}",
                message="You're in! Open the contest page to view instructions, integrated course, and live rank map.",
            )
        except Exception as exc:
            logger.warning(f"Could not notify user on contest registration: {exc}")

        return ContestRegistrationOut(
            id=reg_doc["_id"],
            contest_id=contest_id,
            user_id=user_id,
            user_name=reg_doc["user_name"],
            user_email=reg_doc["user_email"],
            status="REGISTERED",
            payment_id=payment_id,
            order_id=order_id,
            amount_paid=amount_paid,
            reward_credited=False,
            redirect_path=f"/contest/{contest_id}",
            registered_at=now,
        )

    # ── Admin CRUD ────────────────────────────────────────────────────────────

    async def create_contest(self, req: ContestCreateRequest, admin_id: str) -> ContestOut:
        if req.course_id and not await self.course_repo.get_by_id(req.course_id):
            raise BadRequestException(f"Linked course '{req.course_id}' does not exist.")
        if req.test_id and not await self.db.tests.find_one({"_id": req.test_id}):
            raise BadRequestException(f"Linked test '{req.test_id}' does not exist.")

        now = datetime.now(timezone.utc)
        contest_id = f"contest-{uuid.uuid4().hex[:10]}"
        doc = {
            "_id": contest_id,
            "title": req.title.strip(),
            "tagline": req.tagline.strip(),
            "description": req.description.strip(),
            "status": req.status.value,
            "course_id": req.course_id,
            "test_id": req.test_id,
            "entry_fee_rupees": int(req.entry_fee_rupees),
            "instructions": (
                [line.strip() for line in req.instructions if line.strip()]
                if req.instructions
                else list(DEFAULT_CONTEST_INSTRUCTIONS)
            ),
            "start_time": req.start_time,
            "end_time": req.end_time,
            "rewards_distributed": False,
            "rewards_distributed_at": None,
            "created_by": admin_id,
            "created_at": now,
            "updated_at": now,
        }
        await self.contest_repo.insert(doc)
        return await self._to_contest_out(doc, user_id=admin_id)

    async def update_contest(self, contest_id: str, req: ContestUpdateRequest) -> ContestOut:
        await self._require_contest(contest_id)
        changes = req.model_dump(exclude_none=True)
        if "status" in changes:
            changes["status"] = changes["status"].value
        if "course_id" in changes and changes["course_id"]:
            if not await self.course_repo.get_by_id(changes["course_id"]):
                raise BadRequestException(f"Linked course '{changes['course_id']}' does not exist.")
        if "test_id" in changes and changes["test_id"]:
            if not await self.db.tests.find_one({"_id": changes["test_id"]}):
                raise BadRequestException(f"Linked test '{changes['test_id']}' does not exist.")
        changes["updated_at"] = datetime.now(timezone.utc)
        updated = await self.contest_repo.update(contest_id, changes)
        return await self._to_contest_out(updated)

    # ── Public / Student ──────────────────────────────────────────────────────

    async def list_contests(
        self, status: Optional[str] = None, user_id: Optional[str] = None
    ) -> List[ContestOut]:
        user_doc = await self.user_repo.get_by_id(user_id) if user_id else None
        docs = await self.contest_repo.list_contests(status=status)
        return [await self._to_contest_out(d, user_id=user_id, user_doc=user_doc) for d in docs]

    async def get_contest(
        self, contest_id: str, user_id: Optional[str] = None
    ) -> ContestOut:
        doc = await self._require_contest(contest_id)
        user_doc = await self.user_repo.get_by_id(user_id) if user_id else None
        return await self._to_contest_out(doc, user_id=user_id, user_doc=user_doc)

    async def register_free(self, contest_id: str, user_id: str) -> ContestRegistrationOut:
        contest = await self._require_contest(contest_id)
        if int(contest.get("entry_fee_rupees", 0)) > 0:
            raise BadRequestException(
                "This contest requires payment. Use create-order and verify-payment to register."
            )
        return await self._finalize_registration(contest, user_id, amount_paid=0.0)

    async def create_order(self, contest_id: str, user_id: str) -> ContestOrderResponse:
        contest = await self._require_contest(contest_id)
        if await self.reg_repo.get_registration(contest_id, user_id):
            raise ConflictException("You are already registered for this contest.")

        fee_rupees = int(contest.get("entry_fee_rupees", 0))
        if fee_rupees <= 0:
            raise BadRequestException("This contest is free. Use the direct register endpoint.")

        amount_paise = fee_rupees * 100
        receipt = f"cnt_{contest_id[-8:]}_{uuid.uuid4().hex[:6]}"
        notes = {
            "source": "contest_registration",
            "contest_id": contest_id,
            "contest_title": contest["title"],
            "user_id": user_id,
        }
        order_info = create_razorpay_order(
            amount_paise=amount_paise,
            currency="INR",
            receipt=receipt,
            notes=notes,
        )
        await record_order_in_db(
            db=self.db,
            order_id=order_info["order_id"],
            amount_paise=amount_paise,
            currency="INR",
            receipt=order_info["receipt"],
            user_id=user_id,
            course_id=contest.get("course_id"),
            notes=notes,
        )
        return ContestOrderResponse(
            contest_id=contest_id,
            order_id=order_info["order_id"],
            amount_paise=amount_paise,
            amount_rupees=fee_rupees,
            currency="INR",
            receipt=order_info["receipt"],
            key_id=order_info["key_id"],
        )

    async def verify_payment(
        self, contest_id: str, user_id: str, req: ContestVerifyPaymentRequest
    ) -> ContestRegistrationOut:
        contest = await self._require_contest(contest_id)
        order_id = (req.razorpay_order_id or req.order_id or "").strip()
        payment_id = (req.razorpay_payment_id or req.payment_id or "").strip()
        signature = (req.razorpay_signature or req.signature or "").strip()

        if not order_id or not payment_id or not signature:
            raise BadRequestException(
                "Missing required payment verification fields (order_id, payment_id, signature)."
            )

        existing = await self.reg_repo.get_registration(contest_id, user_id)
        if existing and existing.get("payment_id") == payment_id:
            return await self._finalize_registration(contest, user_id)

        order_doc = await self.db["orders"].find_one({"_id": order_id})
        if order_doc:
            notes = order_doc.get("notes", {})
            if notes.get("contest_id") != contest_id or order_doc.get("user_id") != user_id:
                raise BadRequestException("Order does not match this contest registration.")

        if not settings.RAZORPAY_KEY_SECRET:
            raise UnauthorizedException("Razorpay secret key is not configured.")

        if not verify_razorpay_signature(order_id, payment_id, signature):
            raise BadRequestException("Payment signature verification failed. Signature mismatch.")

        fee_rupees = int(contest.get("entry_fee_rupees", 0))
        await record_payment_in_db(
            db=self.db,
            order_id=order_id,
            payment_id=payment_id,
            signature=signature,
            amount_paise=fee_rupees * 100,
            user_id=user_id,
            source="contest_registration",
            metadata={"contest_id": contest_id, "contest_title": contest["title"]},
        )

        return await self._finalize_registration(
            contest,
            user_id,
            order_id=order_id,
            payment_id=payment_id,
            amount_paid=float(fee_rupees),
        )

    async def get_rank_map(
        self, contest_id: str, user_id: Optional[str] = None
    ) -> ContestRankMapOut:
        contest = await self._require_contest(contest_id)
        entries, total_attempted = await self._compute_rank_entries(contest, current_user_id=user_id)
        total_reg = len(entries)

        my_entry = next((e for e in entries if e.is_current_user), None)
        percentile: Optional[float] = None
        score_to_next: Optional[float] = None
        next_tier_label: Optional[str] = None

        if my_entry and total_reg > 0:
            percentile = round(((total_reg - my_entry.rank + 1) / total_reg) * 100, 1)
            target_rank = None
            if my_entry.rank > 5:
                target_rank, next_tier_label = 5, "Top 5 (₹500 Cash)"
            elif my_entry.rank > 2:
                target_rank, next_tier_label = 2, "2nd Rank (₹2,000 Cash)"
            elif my_entry.rank == 2:
                target_rank, next_tier_label = 1, "1st Rank (₹5,000 Cash)"

            if target_rank and len(entries) >= target_rank:
                target_score = entries[target_rank - 1].score
                score_to_next = round(max(0.0, target_score - my_entry.score), 2)

        tier_distribution: List[TierSummaryOut] = []
        for t in PRIZE_TIERS:
            filled = sum(1 for e in entries if e.tier == t["tier"])
            tier_distribution.append(TierSummaryOut(**t, filled_count=filled))

        return ContestRankMapOut(
            contest_id=contest_id,
            contest_title=contest["title"],
            contest_status=ContestStatus(contest.get("status", ContestStatus.LIVE.value)),
            total_registered=total_reg,
            total_attempted=total_attempted,
            total_cash_prize_pool=TOTAL_CASH_PRIZE_POOL,
            consolation_prep_coins=CONSOLATION_PREP_COINS,
            is_current_user_registered=my_entry is not None,
            current_user_entry=my_entry,
            current_user_percentile=percentile,
            score_to_next_tier=score_to_next,
            next_tier_label=next_tier_label,
            tier_distribution=tier_distribution,
            podium=entries[:3],
            leaderboard=entries,
            rewards_distributed=bool(contest.get("rewards_distributed", False)),
        )

    async def get_my_dashboard(self, user_id: str) -> List[MyContestDashboardItemOut]:
        user_doc = await self.user_repo.get_by_id(user_id)
        regs = await self.reg_repo.list_for_user(user_id)
        items: List[MyContestDashboardItemOut] = []
        for reg in regs:
            contest = await self.contest_repo.get_by_id(reg["contest_id"])
            if not contest:
                continue
            entries, _ = await self._compute_rank_entries(contest, current_user_id=user_id)
            my_entry = next((e for e in entries if e.is_current_user), None)
            contest_out = await self._to_contest_out(contest, user_id=user_id, user_doc=user_doc)
            items.append(
                MyContestDashboardItemOut(
                    contest=contest_out,
                    rank=my_entry.rank if my_entry else None,
                    total_registered=len(entries),
                    score=my_entry.score if my_entry else 0.0,
                    accuracy_percentage=my_entry.accuracy_percentage if my_entry else 0.0,
                    has_attempted=my_entry.has_attempted if my_entry else False,
                    projected_reward_type=my_entry.reward_type if my_entry else None,
                    projected_reward_amount=my_entry.reward_amount if my_entry else None,
                    projected_reward_label=my_entry.reward_label if my_entry else None,
                    reward_credited=bool(reg.get("reward_credited", False)),
                    registered_at=reg.get("registered_at"),
                )
            )
        return items

    # ── Admin: Finalize Contest & Distribute Prize Pool / PrepCoins ───────────

    async def distribute_rewards(self, contest_id: str) -> ContestRewardDistributionOut:
        """
        Idempotent reward settlement:
          - Rank 1      : ₹5,000 Cash (recorded as eligible)
          - Rank 2      : ₹2,000 Cash (recorded as eligible)
          - Rank 3 - 5  : ₹500 Cash each (recorded as eligible)
          - Rank 6+     : +100 PrepCoins credited directly via UserRepository.update_coins()
        """
        contest = await self._require_contest(contest_id)
        entries, _ = await self._compute_rank_entries(contest)
        now = datetime.now(timezone.utc)

        cash_winners = 0
        coins_credited_count = 0
        total_coins_awarded = 0

        for entry in entries:
            reg = await self.reg_repo.get_registration(contest_id, entry.user_id)
            if not reg or reg.get("reward_credited"):
                if entry.reward_type == RewardType.CASH.value:
                    cash_winners += 1
                continue

            if entry.reward_type == RewardType.CASH.value:
                cash_winners += 1
                await self.reg_repo.update(
                    reg["_id"],
                    {
                        "final_rank": entry.rank,
                        "reward_type": RewardType.CASH.value,
                        "reward_amount": entry.reward_amount,
                        "reward_credited": True,
                        "rewarded_at": now,
                    },
                )
                msg = (
                    f"You finished Rank #{entry.rank} in '{contest['title']}' and won "
                    f"₹{entry.reward_amount:,} Cash Prize!"
                )
            else:
                await self.user_repo.update_coins(entry.user_id, entry.reward_amount)
                coins_credited_count += 1
                total_coins_awarded += entry.reward_amount
                await self.reg_repo.update(
                    reg["_id"],
                    {
                        "final_rank": entry.rank,
                        "reward_type": RewardType.PREP_COINS.value,
                        "reward_amount": entry.reward_amount,
                        "reward_credited": True,
                        "rewarded_at": now,
                    },
                )
                msg = (
                    f"You finished Rank #{entry.rank} in '{contest['title']}' and earned "
                    f"{entry.reward_amount} PrepCoins in your wallet!"
                )

            try:
                await self.notifications.notify_user(
                    entry.user_id,
                    "CONTEST_REWARD",
                    title=f"Contest Results: Rank #{entry.rank}",
                    message=msg,
                )
            except Exception as exc:
                logger.warning(f"Failed sending contest reward notification: {exc}")

        await self.contest_repo.update(
            contest_id,
            {
                "status": ContestStatus.COMPLETED.value,
                "rewards_distributed": True,
                "rewards_distributed_at": now,
                "updated_at": now,
            },
        )

        return ContestRewardDistributionOut(
            contest_id=contest_id,
            total_registered=len(entries),
            cash_winners_count=cash_winners,
            prep_coins_credited_count=coins_credited_count,
            total_prep_coins_awarded=total_coins_awarded,
            rewards_distributed_at=now,
            message=(
                f"Rewards settled for {len(entries)} participant(s): "
                f"{cash_winners} cash prize winner(s), {coins_credited_count} user(s) credited "
                f"100 PrepCoins each."
            ),
        )
