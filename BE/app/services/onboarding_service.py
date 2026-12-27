import re
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, Optional
from urllib.parse import urlparse

from email_validator import EmailNotValidError, validate_email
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
from app.models.onboarding import (
    FieldType,
    OnboardingCategoryDef,
    OnboardingFieldDef,
    OnboardingPaymentStatus,
    get_category_def,
)
from app.repositories.onboarding_repo import OnboardingRepository
from app.schemas.onboarding import (
    OnboardingListResponse,
    OnboardingOrderResponse,
    OnboardingSubmissionOut,
    OnboardingVerifyRequest,
    OnboardingVerifyResponse,
)
from app.services.notification_service import NotificationService

_PHONE_DIGITS_RE = re.compile(r"\D+")


def _validate_single_field(field: OnboardingFieldDef, raw_value: Any) -> Any:
    """Validate & normalize a single dynamic field against its schema definition."""
    if raw_value is None:
        if field.required:
            raise ValueError(f"{field.label} is required.")
        return None

    if field.type == FieldType.NUMBER:
        if str(raw_value).strip() == "":
            if field.required:
                raise ValueError(f"{field.label} is required.")
            return None
        try:
            num = int(raw_value)
        except (TypeError, ValueError):
            raise ValueError(f"{field.label} must be a valid whole number.")
        if field.min_value is not None and num < field.min_value:
            raise ValueError(f"{field.label} must be at least {field.min_value}.")
        if field.max_value is not None and num > field.max_value:
            raise ValueError(f"{field.label} must be at most {field.max_value}.")
        return num

    text = str(raw_value).strip()
    if not text:
        if field.required:
            raise ValueError(f"{field.label} is required.")
        return None

    if field.min_length and len(text) < field.min_length:
        raise ValueError(f"{field.label} must be at least {field.min_length} characters.")
    if field.max_length and len(text) > field.max_length:
        raise ValueError(f"{field.label} must be at most {field.max_length} characters.")

    if field.type == FieldType.EMAIL:
        try:
            return validate_email(text, check_deliverability=False).normalized.lower()
        except EmailNotValidError:
            raise ValueError("Please enter a valid email address.")

    if field.type == FieldType.TEL:
        digits = _PHONE_DIGITS_RE.sub("", text)
        if len(digits) < 10 or len(digits) > 15:
            raise ValueError(f"{field.label} must contain between 10 and 15 digits.")
        return f"+{digits}" if text.startswith("+") else digits

    if field.type == FieldType.URL:
        candidate = text if re.match(r"^https?://", text, re.IGNORECASE) else f"https://{text}"
        parsed = urlparse(candidate)
        if parsed.scheme not in ("http", "https") or not parsed.netloc or "." not in parsed.netloc:
            raise ValueError(f"Please enter a valid URL for {field.label}.")
        return candidate

    if field.type == FieldType.SELECT:
        if field.options and text not in field.options:
            raise ValueError(f"Please select a valid option for {field.label}.")
        return text

    return text


def validate_category_payload(
    category: OnboardingCategoryDef, raw_data: Dict[str, Any]
) -> Dict[str, Any]:
    """Validate an incoming submission dict strictly against the category definition."""
    if not isinstance(raw_data, dict):
        raise BadRequestException("Submission data must be a JSON object.")

    cleaned: Dict[str, Any] = {}
    errors: Dict[str, str] = {}

    for field in category.fields:
        try:
            cleaned[field.name] = _validate_single_field(field, raw_data.get(field.name))
        except ValueError as exc:
            errors[field.name] = str(exc)

    if errors:
        first_msg = next(iter(errors.values()))
        raise BadRequestException(message=first_msg, details={"fields": errors})

    return cleaned


class OnboardingService:
    """
    Generic, category-agnostic partner onboarding & Razorpay checkout service.
    Fee is strictly enforced server-side from the category registry.
    """

    def __init__(self, db: AsyncIOMotorDatabase):
        self.db = db
        self.repo = OnboardingRepository(db)
        self.notifications = NotificationService(db)

    @staticmethod
    def _require_category(slug: str) -> OnboardingCategoryDef:
        cat = get_category_def(slug)
        if not cat:
            raise NotFoundException(f"Onboarding category '{slug}' not found.")
        return cat

    @staticmethod
    def _to_out(doc: Dict[str, Any]) -> OnboardingSubmissionOut:
        cat = get_category_def(doc["category_slug"])
        return OnboardingSubmissionOut(
            id=doc["_id"],
            onboarding_number=doc["onboarding_number"],
            category_slug=doc["category_slug"],
            category_title=doc.get("category_title") or (cat.title if cat else doc["category_slug"]),
            data=doc.get("data", {}),
            amount_rupees=int(doc.get("amount_rupees", cat.fee_rupees if cat else 500)),
            amount_paise=int(doc.get("amount_paise", cat.fee_paise if cat else 50000)),
            currency=doc.get("currency", cat.currency if cat else "INR"),
            payment_status=OnboardingPaymentStatus(
                doc.get("payment_status", OnboardingPaymentStatus.PENDING.value)
            ),
            payment_completed=bool(doc.get("payment_completed", False)),
            razorpay_order_id=doc.get("razorpay_order_id"),
            razorpay_payment_id=doc.get("razorpay_payment_id"),
            last_failure_reason=doc.get("last_failure_reason"),
            paid_at=doc.get("paid_at"),
            user_id=doc.get("user_id"),
            created_at=doc["created_at"],
            updated_at=doc["updated_at"],
        )

    async def _require_submission(self, onboarding_id: str) -> Dict[str, Any]:
        doc = await self.repo.get_by_id(onboarding_id)
        if not doc:
            raise NotFoundException(f"Onboarding submission '{onboarding_id}' not found.")
        return doc

    async def create_submission(
        self,
        category_slug: str,
        raw_data: Dict[str, Any],
        user_id: Optional[str] = None,
    ) -> OnboardingSubmissionOut:
        category = self._require_category(category_slug)
        cleaned_data = validate_category_payload(category, raw_data)

        onboarding_id = str(uuid.uuid4())
        now = datetime.now(timezone.utc)
        doc = {
            "_id": onboarding_id,
            "onboarding_number": f"{category.ref_prefix}-{str(uuid.uuid4().int)[:6]}",
            "category_slug": category.slug,
            "category_title": category.title,
            "data": cleaned_data,
            "amount_rupees": category.fee_rupees,
            "amount_paise": category.fee_paise,
            "currency": category.currency,
            "payment_status": OnboardingPaymentStatus.PENDING.value,
            "payment_completed": False,
            "razorpay_order_id": None,
            "razorpay_payment_id": None,
            "razorpay_signature": None,
            "last_failure_reason": None,
            "paid_at": None,
            "user_id": user_id,
            "created_at": now,
            "updated_at": now,
        }
        await self.repo.insert(doc)
        logger.info(
            f"Partner onboarding created: {doc['onboarding_number']} [{category.slug}]"
        )
        return self._to_out(doc)

    async def update_submission(
        self,
        onboarding_id: str,
        raw_data: Dict[str, Any],
    ) -> OnboardingSubmissionOut:
        doc = await self._require_submission(onboarding_id)
        if (
            doc.get("payment_completed")
            or doc.get("payment_status") == OnboardingPaymentStatus.PAYMENT_DONE.value
        ):
            raise ConflictException(
                "Onboarding payment is already completed and details can no longer be edited."
            )

        category = self._require_category(doc["category_slug"])
        cleaned_data = validate_category_payload(category, raw_data)

        updated = await self.repo.update(
            onboarding_id,
            {
                "data": cleaned_data,
                "updated_at": datetime.now(timezone.utc),
            },
        )
        return self._to_out(updated)

    async def get_submission(self, onboarding_id: str) -> OnboardingSubmissionOut:
        return self._to_out(await self._require_submission(onboarding_id))

    async def create_payment_order(
        self,
        onboarding_id: str,
        user_id: Optional[str] = None,
    ) -> OnboardingOrderResponse:
        doc = await self._require_submission(onboarding_id)
        if (
            doc.get("payment_completed")
            or doc.get("payment_status") == OnboardingPaymentStatus.PAYMENT_DONE.value
        ):
            raise ConflictException("Payment has already been completed for this onboarding.")

        category = self._require_category(doc["category_slug"])
        data = doc.get("data", {})
        receipt = f"{category.ref_prefix.lower()}_{doc['onboarding_number'].lower().replace('-', '_')}_{uuid.uuid4().hex[:5]}"
        notes = {
            "source": "partner_onboarding",
            "category_slug": category.slug,
            "category_title": category.title,
            "onboarding_id": onboarding_id,
            "onboarding_number": doc["onboarding_number"],
            "name": data.get("name"),
            "email": data.get("email"),
            "business_name": data.get("business_name"),
        }

        order_info = create_razorpay_order(
            amount_paise=category.fee_paise,
            currency=category.currency,
            receipt=receipt,
            notes=notes,
        )

        await record_order_in_db(
            db=self.db,
            order_id=order_info["order_id"],
            amount_paise=category.fee_paise,
            currency=category.currency,
            receipt=order_info["receipt"],
            user_id=user_id or doc.get("user_id"),
            notes=notes,
        )

        await self.repo.update(
            onboarding_id,
            {
                "payment_status": OnboardingPaymentStatus.ORDER_CREATED.value,
                "razorpay_order_id": order_info["order_id"],
                "last_failure_reason": None,
                "updated_at": datetime.now(timezone.utc),
            },
        )

        return OnboardingOrderResponse(
            onboarding_id=onboarding_id,
            onboarding_number=doc["onboarding_number"],
            category_slug=category.slug,
            order_id=order_info["order_id"],
            amount=category.fee_paise,
            amount_paise=category.fee_paise,
            amount_rupees=category.fee_rupees,
            currency=category.currency,
            receipt=order_info["receipt"],
            key_id=order_info["key_id"],
        )

    async def verify_payment(
        self,
        onboarding_id: str,
        req: OnboardingVerifyRequest,
        user_id: Optional[str] = None,
    ) -> OnboardingVerifyResponse:
        doc = await self._require_submission(onboarding_id)
        category = self._require_category(doc["category_slug"])

        order_id = (req.razorpay_order_id or req.order_id or "").strip()
        payment_id = (req.razorpay_payment_id or req.payment_id or "").strip()
        signature = (req.razorpay_signature or req.signature or "").strip()

        if not order_id or not payment_id or not signature:
            raise BadRequestException(
                "Missing required payment verification fields (order_id, payment_id, signature)."
            )

        if (
            doc.get("payment_status") == OnboardingPaymentStatus.PAYMENT_DONE.value
            and doc.get("razorpay_payment_id") == payment_id
        ):
            return OnboardingVerifyResponse(
                submission=self._to_out(doc),
                order_id=doc.get("razorpay_order_id") or order_id,
                payment_id=payment_id,
                payment_status=OnboardingPaymentStatus.PAYMENT_DONE,
                message="Payment already verified and onboarding is complete.",
            )

        if (
            doc.get("payment_completed")
            or doc.get("payment_status") == OnboardingPaymentStatus.PAYMENT_DONE.value
        ):
            raise ConflictException("Payment has already been completed for this onboarding.")

        expected_order_id = doc.get("razorpay_order_id")
        if not expected_order_id:
            raise BadRequestException(
                "No Razorpay order found for this onboarding record. Please initiate payment first."
            )
        if order_id != expected_order_id:
            raise BadRequestException("Order ID does not match this onboarding record.")

        if not settings.RAZORPAY_KEY_SECRET:
            raise UnauthorizedException("Razorpay secret key is not configured.")

        if not verify_razorpay_signature(order_id, payment_id, signature):
            await self.repo.update(
                onboarding_id,
                {
                    "payment_status": OnboardingPaymentStatus.FAILED.value,
                    "last_failure_reason": "Signature verification failed",
                    "updated_at": datetime.now(timezone.utc),
                },
            )
            raise BadRequestException("Payment signature verification failed. Signature mismatch.")

        now = datetime.now(timezone.utc)
        data = doc.get("data", {})

        await record_payment_in_db(
            db=self.db,
            order_id=order_id,
            payment_id=payment_id,
            signature=signature,
            amount_paise=category.fee_paise,
            user_id=user_id or doc.get("user_id"),
            source=f"partner_onboarding:{category.slug}",
            metadata={
                "onboarding_id": onboarding_id,
                "onboarding_number": doc["onboarding_number"],
                "category_slug": category.slug,
                "category_title": category.title,
                "name": data.get("name"),
                "email": data.get("email"),
                "business_name": data.get("business_name"),
            },
        )

        updated = await self.repo.update(
            onboarding_id,
            {
                "payment_status": OnboardingPaymentStatus.PAYMENT_DONE.value,
                "payment_completed": True,
                "razorpay_payment_id": payment_id,
                "razorpay_signature": signature,
                "last_failure_reason": None,
                "paid_at": now,
                "updated_at": now,
            },
        )

        try:
            await self.notifications.notify_admins(
                "PARTNER_ONBOARDING_PAID",
                title=f"{category.short_title} onboarded: {doc['onboarding_number']}",
                message=(
                    f"{data.get('name', 'Partner')} ({data.get('business_name', category.title)}) "
                    f"completed ₹{category.fee_rupees} onboarding payment ({payment_id})."
                ),
            )
        except Exception as exc:
            logger.warning(f"Could not notify admins for onboarding {onboarding_id}: {exc}")

        logger.info(
            f"Partner onboarding paid: {doc['onboarding_number']} [{category.slug}] ({payment_id})"
        )

        return OnboardingVerifyResponse(
            submission=self._to_out(updated),
            order_id=order_id,
            payment_id=payment_id,
            payment_status=OnboardingPaymentStatus.PAYMENT_DONE,
            message=f"Payment verified! {category.title} onboarding is complete.",
        )

    async def mark_payment_failed(
        self,
        onboarding_id: str,
        order_id: Optional[str] = None,
        reason: Optional[str] = None,
    ) -> OnboardingSubmissionOut:
        doc = await self._require_submission(onboarding_id)
        if (
            doc.get("payment_completed")
            or doc.get("payment_status") == OnboardingPaymentStatus.PAYMENT_DONE.value
        ):
            return self._to_out(doc)

        updated = await self.repo.update(
            onboarding_id,
            {
                "payment_status": OnboardingPaymentStatus.FAILED.value,
                "last_failure_reason": (reason or "Payment failed or was cancelled").strip()[:500],
                "updated_at": datetime.now(timezone.utc),
            },
        )
        return self._to_out(updated)

    async def list_submissions(
        self,
        category_slug: Optional[str] = None,
        payment_status: Optional[str] = None,
        search: Optional[str] = None,
        skip: int = 0,
        limit: int = 50,
    ) -> OnboardingListResponse:
        docs = await self.repo.list_submissions(
            category_slug=category_slug,
            payment_status=payment_status,
            search=search,
            skip=skip,
            limit=limit,
        )
        total = await self.repo.count_submissions(
            category_slug=category_slug,
            payment_status=payment_status,
            search=search,
        )
        stats = await self.repo.get_stats()
        return OnboardingListResponse(
            items=[self._to_out(d) for d in docs],
            total=total,
            stats=stats,
        )
