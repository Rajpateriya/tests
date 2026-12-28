from datetime import datetime, timezone
from enum import Enum
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field


class ContestStatus(str, Enum):
    UPCOMING = "UPCOMING"
    LIVE = "LIVE"
    COMPLETED = "COMPLETED"


class RewardType(str, Enum):
    CASH = "CASH"
    PREP_COINS = "PREP_COINS"


# ── Single Source of Truth: Contest Prize Pool Rules ──────────────────────────
# Rank 1       : ₹5,000 Cash
# Rank 2       : ₹2,000 Cash
# Rank 3 - 5   : ₹500 Cash each
# Rank 6+      : 100 PrepCoins each (uses existing UserRepository.update_coins)

PRIZE_TIERS: List[Dict[str, Any]] = [
    {
        "tier": "CHAMPION",
        "label": "1st Rank",
        "min_rank": 1,
        "max_rank": 1,
        "reward_type": RewardType.CASH.value,
        "reward_amount": 5000,
        "display": "₹5,000",
    },
    {
        "tier": "RUNNER_UP",
        "label": "2nd Rank",
        "min_rank": 2,
        "max_rank": 2,
        "reward_type": RewardType.CASH.value,
        "reward_amount": 2000,
        "display": "₹2,000",
    },
    {
        "tier": "TOP_FIVE",
        "label": "3rd – 5th Rank",
        "min_rank": 3,
        "max_rank": 5,
        "reward_type": RewardType.CASH.value,
        "reward_amount": 500,
        "display": "₹500 each",
    },
    {
        "tier": "PARTICIPANT",
        "label": "Rank 6 & Beyond",
        "min_rank": 6,
        "max_rank": None,
        "reward_type": RewardType.PREP_COINS.value,
        "reward_amount": 100,
        "display": "100 PrepCoins each",
    },
]

CONSOLATION_PREP_COINS: int = 100
TOTAL_CASH_PRIZE_POOL: int = 5000 + 2000 + (3 * 500)  # ₹8,500

DEFAULT_CONTEST_INSTRUCTIONS: List[str] = [
    "Only users who have completed registration for this contest are included in the Live Rank Map.",
    "Rankings update in real time based on your best COMPLETED attempt on the contest's linked test.",
    "Tie-breaker order: (1) Higher Score → (2) Higher Accuracy % → (3) Shorter Time Taken → (4) Earlier Registration.",
    "Prize Pool: Rank 1 gets ₹5,000, Rank 2 gets ₹2,000, Ranks 3–5 get ₹500 each, and all remaining registered participants receive 100 PrepCoins each.",
    "Ensure a stable internet connection and avoid switching tabs during the live contest exam.",
    "PrepCoins rewards are credited directly to your existing PrepMagnet wallet once the contest concludes.",
]


def resolve_reward_for_rank(rank: int) -> Dict[str, Any]:
    """Deterministic reward lookup for any 1-indexed contest rank."""
    if rank == 1:
        return {
            "tier": "CHAMPION",
            "reward_type": RewardType.CASH.value,
            "reward_amount": 5000,
            "reward_label": "₹5,000 Cash Prize",
        }
    if rank == 2:
        return {
            "tier": "RUNNER_UP",
            "reward_type": RewardType.CASH.value,
            "reward_amount": 2000,
            "reward_label": "₹2,000 Cash Prize",
        }
    if 3 <= rank <= 5:
        return {
            "tier": "TOP_FIVE",
            "reward_type": RewardType.CASH.value,
            "reward_amount": 500,
            "reward_label": "₹500 Cash Prize",
        }
    return {
        "tier": "PARTICIPANT",
        "reward_type": RewardType.PREP_COINS.value,
        "reward_amount": CONSOLATION_PREP_COINS,
        "reward_label": f"{CONSOLATION_PREP_COINS} PrepCoins",
    }


class ContestInDB(BaseModel):
    id: str = Field(alias="_id")
    title: str
    tagline: str = ""
    description: str = ""
    status: ContestStatus = ContestStatus.LIVE
    course_id: Optional[str] = None
    test_id: Optional[str] = None
    entry_fee_rupees: int = 0
    instructions: List[str] = Field(default_factory=lambda: list(DEFAULT_CONTEST_INSTRUCTIONS))
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None
    rewards_distributed: bool = False
    rewards_distributed_at: Optional[datetime] = None
    created_by: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    model_config = {"populate_by_name": True}
