from typing import List, Optional

from fastapi import APIRouter, Depends, Query, status
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.api.v1.deps import get_current_user, get_optional_current_user, require_admin
from app.core.rate_limiter import check_rate_limit
from app.db.mongodb import get_db
from app.schemas.common import APIResponse
from app.schemas.contest import (
    ContestCreateRequest,
    ContestOrderResponse,
    ContestOut,
    ContestRankMapOut,
    ContestRegistrationOut,
    ContestRewardDistributionOut,
    ContestUpdateRequest,
    ContestVerifyPaymentRequest,
    MyContestDashboardItemOut,
)
from app.schemas.user import UserResponse
from app.services.contest_service import ContestService

router = APIRouter(
    prefix="/contests",
    tags=["Contests & Rank Map"],
    dependencies=[Depends(check_rate_limit)],
)


@router.get("", response_model=APIResponse[List[ContestOut]])
async def list_contests(
    status_filter: Optional[str] = Query(
        None,
        alias="status",
        pattern="^(UPCOMING|LIVE|COMPLETED)$",
    ),
    current_user: Optional[UserResponse] = Depends(get_optional_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """Public: list contests with prize pool, linked course, live count, and user's rank if registered."""
    contests = await ContestService(db).list_contests(
        status=status_filter,
        user_id=current_user.id if current_user else None,
    )
    return APIResponse(
        success=True,
        message=f"Retrieved {len(contests)} contest(s)",
        data=contests,
    )


@router.get("/my-dashboard", response_model=APIResponse[List[MyContestDashboardItemOut]])
async def get_my_contest_dashboard(
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """Authenticated: contest dashboard summary for all contests the user has registered for."""
    items = await ContestService(db).get_my_dashboard(current_user.id)
    return APIResponse(
        success=True,
        message=f"Retrieved {len(items)} registered contest(s)",
        data=items,
    )


@router.post("", response_model=APIResponse[ContestOut], status_code=status.HTTP_201_CREATED)
async def create_contest(
    req: ContestCreateRequest,
    admin: UserResponse = Depends(require_admin),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """Admin: create a contest linked to a course & test."""
    contest = await ContestService(db).create_contest(req, admin_id=admin.id)
    return APIResponse(
        success=True,
        message=f"Contest '{contest.title}' created successfully.",
        data=contest,
    )


@router.get("/{contest_id}", response_model=APIResponse[ContestOut])
async def get_contest(
    contest_id: str,
    current_user: Optional[UserResponse] = Depends(get_optional_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """Public: retrieve full contest details, instructions, prize pool, linked course, and user rank."""
    contest = await ContestService(db).get_contest(
        contest_id,
        user_id=current_user.id if current_user else None,
    )
    return APIResponse(
        success=True,
        message="Contest details retrieved",
        data=contest,
    )


@router.put("/{contest_id}", response_model=APIResponse[ContestOut])
async def update_contest(
    contest_id: str,
    req: ContestUpdateRequest,
    admin: UserResponse = Depends(require_admin),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """Admin: update contest details, status, linked course/test, or instructions."""
    contest = await ContestService(db).update_contest(contest_id, req)
    return APIResponse(
        success=True,
        message="Contest updated successfully.",
        data=contest,
    )


@router.post("/{contest_id}/register", response_model=APIResponse[ContestRegistrationOut])
async def register_free_contest(
    contest_id: str,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """Authenticated: register directly for a free contest and unlock its linked course."""
    reg = await ContestService(db).register_free(contest_id, current_user.id)
    return APIResponse(
        success=True,
        message="Successfully registered for the contest!",
        data=reg,
    )


@router.post("/{contest_id}/create-order", response_model=APIResponse[ContestOrderResponse])
async def create_contest_order(
    contest_id: str,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """Authenticated: create a Razorpay order for a paid contest registration."""
    order = await ContestService(db).create_order(contest_id, current_user.id)
    return APIResponse(
        success=True,
        message=f"Razorpay order created for ₹{order.amount_rupees} contest entry fee.",
        data=order,
    )


@router.post("/{contest_id}/verify-payment", response_model=APIResponse[ContestRegistrationOut])
async def verify_contest_payment(
    contest_id: str,
    req: ContestVerifyPaymentRequest,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """Authenticated: verify Razorpay signature, register user, and unlock linked course."""
    reg = await ContestService(db).verify_payment(contest_id, current_user.id, req)
    return APIResponse(
        success=True,
        message="Payment verified! Redirecting to contest arena.",
        data=reg,
    )


@router.get("/{contest_id}/rank-map", response_model=APIResponse[ContestRankMapOut])
async def get_contest_rank_map(
    contest_id: str,
    current_user: Optional[UserResponse] = Depends(get_optional_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """Public: live rank map strictly across users registered for this contest."""
    rank_map = await ContestService(db).get_rank_map(
        contest_id,
        user_id=current_user.id if current_user else None,
    )
    return APIResponse(
        success=True,
        message="Live contest rank map retrieved",
        data=rank_map,
    )


@router.post(
    "/{contest_id}/distribute-rewards",
    response_model=APIResponse[ContestRewardDistributionOut],
)
async def distribute_contest_rewards(
    contest_id: str,
    admin: UserResponse = Depends(require_admin),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """Admin: settle final ranks — ₹5k / ₹2k / ₹500×3 cash prizes, 100 PrepCoins each for Rank 6+."""
    result = await ContestService(db).distribute_rewards(contest_id)
    return APIResponse(
        success=True,
        message=result.message,
        data=result,
    )
