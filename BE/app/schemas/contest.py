from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field

from app.models.contest import ContestStatus


class PrizeTierOut(BaseModel):
    tier: str
    label: str
    min_rank: int
    max_rank: Optional[int] = None
    reward_type: str
    reward_amount: int
    display: str


class LinkedCourseSummaryOut(BaseModel):
    id: str
    title: str
    target_exam: str = ""
    tagline: str = ""
    total_quizzes: int = 0
    subjects: List[str] = Field(default_factory=list)
    is_enrolled: bool = False


class ContestCreateRequest(BaseModel):
    title: str = Field(..., min_length=3, max_length=150)
    tagline: str = Field(default="", max_length=240)
    description: str = Field(default="", max_length=4000)
    status: ContestStatus = ContestStatus.LIVE
    course_id: Optional[str] = None
    test_id: Optional[str] = None
    entry_fee_rupees: int = Field(default=0, ge=0, le=50000)
    instructions: Optional[List[str]] = None
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None


class ContestUpdateRequest(BaseModel):
    title: Optional[str] = Field(default=None, min_length=3, max_length=150)
    tagline: Optional[str] = Field(default=None, max_length=240)
    description: Optional[str] = Field(default=None, max_length=4000)
    status: Optional[ContestStatus] = None
    course_id: Optional[str] = None
    test_id: Optional[str] = None
    entry_fee_rupees: Optional[int] = Field(default=None, ge=0, le=50000)
    instructions: Optional[List[str]] = None
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None


class ContestOut(BaseModel):
    id: str
    title: str
    tagline: str
    description: str
    status: ContestStatus
    course_id: Optional[str] = None
    test_id: Optional[str] = None
    entry_fee_rupees: int
    instructions: List[str]
    prize_tiers: List[PrizeTierOut]
    total_cash_prize_pool: int
    consolation_prep_coins: int
    registered_count: int = 0
    live_participants_count: int = 0
    is_registered: bool = False
    user_rank: Optional[int] = None
    user_score: Optional[float] = None
    user_reward_label: Optional[str] = None
    linked_course: Optional[LinkedCourseSummaryOut] = None
    rewards_distributed: bool = False
    rewards_distributed_at: Optional[datetime] = None
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ContestOrderResponse(BaseModel):
    contest_id: str
    order_id: str
    amount_paise: int
    amount_rupees: int
    currency: str = "INR"
    receipt: str
    key_id: str


class ContestVerifyPaymentRequest(BaseModel):
    order_id: Optional[str] = None
    payment_id: Optional[str] = None
    signature: Optional[str] = None
    razorpay_order_id: Optional[str] = None
    razorpay_payment_id: Optional[str] = None
    razorpay_signature: Optional[str] = None


class ContestRegistrationOut(BaseModel):
    id: str
    contest_id: str
    user_id: str
    user_name: str
    user_email: str
    status: str = "REGISTERED"
    payment_id: Optional[str] = None
    order_id: Optional[str] = None
    amount_paid: float = 0.0
    reward_credited: bool = False
    reward_type: Optional[str] = None
    reward_amount: Optional[int] = None
    redirect_path: str
    registered_at: datetime


class RankMapEntryOut(BaseModel):
    rank: int
    user_id: str
    user_name: str
    score: float
    max_score: float = 0.0
    accuracy_percentage: float = 0.0
    time_taken_seconds: int = 0
    has_attempted: bool = False
    tier: str
    reward_type: str
    reward_amount: int
    reward_label: str
    reward_credited: bool = False
    is_current_user: bool = False
    registered_at: Optional[datetime] = None


class TierSummaryOut(BaseModel):
    tier: str
    label: str
    min_rank: int
    max_rank: Optional[int] = None
    reward_type: str
    reward_amount: int
    display: str
    filled_count: int = 0


class ContestRankMapOut(BaseModel):
    contest_id: str
    contest_title: str
    contest_status: ContestStatus
    total_registered: int
    total_attempted: int
    total_cash_prize_pool: int
    consolation_prep_coins: int
    is_current_user_registered: bool = False
    current_user_entry: Optional[RankMapEntryOut] = None
    current_user_percentile: Optional[float] = None
    score_to_next_tier: Optional[float] = None
    next_tier_label: Optional[str] = None
    tier_distribution: List[TierSummaryOut]
    podium: List[RankMapEntryOut]
    leaderboard: List[RankMapEntryOut]
    rewards_distributed: bool = False


class ContestRewardDistributionOut(BaseModel):
    contest_id: str
    total_registered: int
    cash_winners_count: int
    prep_coins_credited_count: int
    total_prep_coins_awarded: int
    rewards_distributed_at: datetime
    message: str


class MyContestDashboardItemOut(BaseModel):
    contest: ContestOut
    rank: Optional[int] = None
    total_registered: int = 0
    score: float = 0.0
    accuracy_percentage: float = 0.0
    has_attempted: bool = False
    projected_reward_type: Optional[str] = None
    projected_reward_amount: Optional[int] = None
    projected_reward_label: Optional[str] = None
    reward_credited: bool = False
    registered_at: Optional[datetime] = None
