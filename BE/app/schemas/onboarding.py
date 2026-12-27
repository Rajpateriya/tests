from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field

from app.models.onboarding import OnboardingCategoryDef, OnboardingPaymentStatus


class OnboardingSubmissionRequest(BaseModel):
    """Generic payload: validated dynamically against the chosen category's field definitions."""

    data: Dict[str, Any] = Field(default_factory=dict)


class OnboardingSubmissionOut(BaseModel):
    """Sanitized partner onboarding submission (never exposes cryptographic signature)."""

    id: str
    onboarding_number: str
    category_slug: str
    category_title: str
    data: Dict[str, Any]
    amount_rupees: int
    amount_paise: int
    currency: str
    payment_status: OnboardingPaymentStatus
    payment_completed: bool
    razorpay_order_id: Optional[str] = None
    razorpay_payment_id: Optional[str] = None
    last_failure_reason: Optional[str] = None
    paid_at: Optional[datetime] = None
    user_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class OnboardingOrderResponse(BaseModel):
    onboarding_id: str
    onboarding_number: str
    category_slug: str
    order_id: str
    amount: int
    amount_paise: int
    amount_rupees: int
    currency: str
    receipt: str
    key_id: str


class OnboardingVerifyRequest(BaseModel):
    order_id: Optional[str] = None
    payment_id: Optional[str] = None
    signature: Optional[str] = None
    razorpay_order_id: Optional[str] = None
    razorpay_payment_id: Optional[str] = None
    razorpay_signature: Optional[str] = None


class OnboardingFailRequest(BaseModel):
    order_id: Optional[str] = None
    reason: Optional[str] = Field(default=None, max_length=500)


class OnboardingVerifyResponse(BaseModel):
    submission: OnboardingSubmissionOut
    order_id: str
    payment_id: str
    payment_status: OnboardingPaymentStatus
    message: str


class OnboardingListResponse(BaseModel):
    items: List[OnboardingSubmissionOut]
    total: int
    stats: Dict[str, Any]


class OnboardingCategoriesResponse(BaseModel):
    categories: List[OnboardingCategoryDef]
