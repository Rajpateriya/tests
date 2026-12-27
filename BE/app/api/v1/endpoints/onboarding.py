from typing import Optional

from fastapi import APIRouter, Depends, Query, status
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.api.v1.deps import get_optional_current_user, require_admin
from app.core.exceptions import NotFoundException
from app.core.rate_limiter import check_rate_limit
from app.db.mongodb import get_db
from app.models.onboarding import OnboardingCategoryDef, get_category_def, list_category_defs
from app.schemas.common import APIResponse
from app.schemas.onboarding import (
    OnboardingCategoriesResponse,
    OnboardingFailRequest,
    OnboardingListResponse,
    OnboardingOrderResponse,
    OnboardingSubmissionOut,
    OnboardingSubmissionRequest,
    OnboardingVerifyRequest,
    OnboardingVerifyResponse,
)
from app.schemas.user import UserResponse
from app.services.onboarding_service import OnboardingService

router = APIRouter(
    prefix="/onboarding",
    tags=["Partner Onboarding"],
    dependencies=[Depends(check_rate_limit)],
)


@router.get("/categories", response_model=APIResponse[OnboardingCategoriesResponse])
async def list_onboarding_categories():
    """Public: return every onboarding category definition and dynamic form schema."""
    categories = list_category_defs()
    return APIResponse(
        success=True,
        message=f"Loaded {len(categories)} onboarding categories",
        data=OnboardingCategoriesResponse(categories=categories),
    )


@router.get("/categories/{category_slug}", response_model=APIResponse[OnboardingCategoryDef])
async def get_onboarding_category(category_slug: str):
    """Public: return metadata and field schema for one onboarding category."""
    category = get_category_def(category_slug)
    if not category:
        raise NotFoundException(f"Onboarding category '{category_slug}' not found.")
    return APIResponse(
        success=True,
        message="Category definition loaded",
        data=category,
    )


@router.post(
    "/categories/{category_slug}/submissions",
    response_model=APIResponse[OnboardingSubmissionOut],
    status_code=status.HTTP_201_CREATED,
)
async def create_onboarding_submission(
    category_slug: str,
    req: OnboardingSubmissionRequest,
    current_user: Optional[UserResponse] = Depends(get_optional_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """Public: validate dynamic form fields against category schema and save a PENDING draft."""
    submission = await OnboardingService(db).create_submission(
        category_slug=category_slug,
        raw_data=req.data,
        user_id=current_user.id if current_user else None,
    )
    return APIResponse(
        success=True,
        message=f"Details saved ({submission.onboarding_number}). Proceed to payment.",
        data=submission,
    )


@router.get("/submissions", response_model=APIResponse[OnboardingListResponse])
async def list_onboarding_submissions(
    category_slug: Optional[str] = Query(None, max_length=60),
    payment_status: Optional[str] = Query(
        None,
        pattern="^(PENDING|ORDER_CREATED|PAYMENT_DONE|FAILED)$",
    ),
    search: Optional[str] = Query(None, max_length=120),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    admin: UserResponse = Depends(require_admin),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """Admin: list partner onboarding submissions across all categories with stats."""
    result = await OnboardingService(db).list_submissions(
        category_slug=category_slug,
        payment_status=payment_status,
        search=search,
        skip=skip,
        limit=limit,
    )
    return APIResponse(
        success=True,
        message=f"Found {result.total} onboarding submission(s)",
        data=result,
    )


@router.get("/submissions/{onboarding_id}", response_model=APIResponse[OnboardingSubmissionOut])
async def get_onboarding_submission(
    onboarding_id: str,
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """Public (UUID capability token): fetch onboarding submission & payment status."""
    submission = await OnboardingService(db).get_submission(onboarding_id)
    return APIResponse(
        success=True,
        message="Onboarding submission fetched",
        data=submission,
    )


@router.put("/submissions/{onboarding_id}", response_model=APIResponse[OnboardingSubmissionOut])
async def update_onboarding_submission(
    onboarding_id: str,
    req: OnboardingSubmissionRequest,
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """Public (UUID capability token): edit submission details before payment is completed."""
    submission = await OnboardingService(db).update_submission(onboarding_id, req.data)
    return APIResponse(
        success=True,
        message="Onboarding details updated.",
        data=submission,
    )


@router.post(
    "/submissions/{onboarding_id}/create-order",
    response_model=APIResponse[OnboardingOrderResponse],
)
async def create_onboarding_order(
    onboarding_id: str,
    current_user: Optional[UserResponse] = Depends(get_optional_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """Public: create a real Razorpay order for the category's server-enforced fee."""
    order = await OnboardingService(db).create_payment_order(
        onboarding_id,
        user_id=current_user.id if current_user else None,
    )
    return APIResponse(
        success=True,
        message=f"Razorpay order created for ₹{order.amount_rupees} onboarding fee.",
        data=order,
    )


@router.post(
    "/submissions/{onboarding_id}/verify-payment",
    response_model=APIResponse[OnboardingVerifyResponse],
)
async def verify_onboarding_payment(
    onboarding_id: str,
    req: OnboardingVerifyRequest,
    current_user: Optional[UserResponse] = Depends(get_optional_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """Public: verify Razorpay HMAC-SHA256 signature and mark submission PAYMENT_DONE."""
    result = await OnboardingService(db).verify_payment(
        onboarding_id,
        req,
        user_id=current_user.id if current_user else None,
    )
    return APIResponse(
        success=True,
        message=result.message,
        data=result,
    )


@router.post(
    "/submissions/{onboarding_id}/mark-failed",
    response_model=APIResponse[OnboardingSubmissionOut],
)
async def mark_onboarding_payment_failed(
    onboarding_id: str,
    req: OnboardingFailRequest,
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """Public: record a failed Razorpay checkout attempt so the partner can retry safely."""
    submission = await OnboardingService(db).mark_payment_failed(
        onboarding_id,
        order_id=req.order_id,
        reason=req.reason,
    )
    return APIResponse(
        success=True,
        message="Payment failure recorded. You can retry checkout anytime.",
        data=submission,
    )
