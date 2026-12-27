from datetime import datetime
from enum import Enum
from typing import Dict, List, Optional
from pydantic import BaseModel, Field

DEFAULT_ONBOARDING_FEE_RUPEES: int = 500
DEFAULT_ONBOARDING_FEE_PAISE: int = DEFAULT_ONBOARDING_FEE_RUPEES * 100
DEFAULT_ONBOARDING_CURRENCY: str = "INR"


class OnboardingPaymentStatus(str, Enum):
    PENDING = "PENDING"
    ORDER_CREATED = "ORDER_CREATED"
    PAYMENT_DONE = "PAYMENT_DONE"
    FAILED = "FAILED"


class FieldType(str, Enum):
    TEXT = "text"
    EMAIL = "email"
    TEL = "tel"
    URL = "url"
    NUMBER = "number"
    SELECT = "select"
    TEXTAREA = "textarea"


class OnboardingFieldDef(BaseModel):
    """Schema-driven form field definition shared between BE validation and FE rendering."""

    name: str
    label: str
    type: FieldType = FieldType.TEXT
    required: bool = False
    placeholder: str = ""
    section: str = "core"  # "core" | "details" | "optional"
    options: Optional[List[str]] = None
    same_as: Optional[str] = None
    min_length: Optional[int] = None
    max_length: int = 150
    min_value: Optional[int] = None
    max_value: Optional[int] = None
    auto_complete: Optional[str] = None
    full_width: bool = False


class OnboardingCategoryDef(BaseModel):
    """Definition for an onboarding category (single source of truth)."""

    slug: str
    group: str
    title: str
    short_title: str
    tagline: str
    description: str
    badge: str
    icon: str
    accent: str  # "cyan" | "rose" | "violet" | "emerald" | "amber" | "indigo"
    ref_prefix: str
    fee_rupees: int = DEFAULT_ONBOARDING_FEE_RUPEES
    fee_paise: int = DEFAULT_ONBOARDING_FEE_PAISE
    currency: str = DEFAULT_ONBOARDING_CURRENCY
    perks: List[str] = Field(default_factory=list)
    fields: List[OnboardingFieldDef] = Field(default_factory=list)


def _whatsapp_field() -> OnboardingFieldDef:
    return OnboardingFieldDef(
        name="whatsapp_business_number",
        label="WhatsApp Business",
        type=FieldType.TEL,
        required=False,
        placeholder="+91 98765 43210",
        section="optional",
        same_as="phone",
        max_length=20,
    )


def _website_field(placeholder: str = "https://yourbusiness.com") -> OnboardingFieldDef:
    return OnboardingFieldDef(
        name="website",
        label="Website / Portfolio",
        type=FieldType.URL,
        required=False,
        placeholder=placeholder,
        section="optional",
        max_length=255,
        auto_complete="url",
    )


def _instagram_field() -> OnboardingFieldDef:
    return OnboardingFieldDef(
        name="instagram_handle",
        label="Instagram Handle",
        type=FieldType.TEXT,
        required=False,
        placeholder="@yourbrand",
        section="optional",
        max_length=60,
    )


# ── Single Source of Truth Category Registry ──────────────────────────────────
# Add any new business category here — BE validation, fee enforcement, APIs,
# category hub cards, and dynamic onboarding forms all update automatically.

ONBOARDING_CATEGORIES: Dict[str, OnboardingCategoryDef] = {
    "doctor": OnboardingCategoryDef(
        slug="doctor",
        group="Healthcare",
        title="Doctor & Clinic",
        short_title="Doctor",
        tagline="Clinics, Specialists & Multispeciality Centres",
        description="Register your medical practice or clinic with instant verification and WhatsApp Business readiness.",
        badge="Healthcare Partner",
        icon="stethoscope",
        accent="cyan",
        ref_prefix="DOC",
        perks=["Instant verification", "WhatsApp ready", "256-bit TLS encrypted", "Zero hidden fees"],
        fields=[
            OnboardingFieldDef(
                name="name",
                label="Doctor Full Name",
                type=FieldType.TEXT,
                required=True,
                placeholder="Dr. Aisha Sharma",
                section="core",
                min_length=2,
                max_length=120,
                auto_complete="name",
            ),
            OnboardingFieldDef(
                name="email",
                label="Email Address",
                type=FieldType.EMAIL,
                required=True,
                placeholder="dr.aisha@clinic.in",
                section="core",
                auto_complete="email",
            ),
            OnboardingFieldDef(
                name="phone",
                label="Phone Number",
                type=FieldType.TEL,
                required=True,
                placeholder="+91 98765 43210",
                section="core",
                max_length=20,
                auto_complete="tel",
            ),
            OnboardingFieldDef(
                name="business_name",
                label="Clinic / Hospital Name",
                type=FieldType.TEXT,
                required=True,
                placeholder="Sunrise Care Clinic",
                section="core",
                min_length=2,
                max_length=150,
                auto_complete="organization",
            ),
            _whatsapp_field(),
            _website_field("https://yourclinic.com"),
        ],
    ),
    "makeup-artist": OnboardingCategoryDef(
        slug="makeup-artist",
        group="Beauty & Wellness",
        title="Makeup Artist",
        short_title="Makeup Artist",
        tagline="Bridal, Glam, Editorial & Freelance Artists",
        description="Showcase your artistry, specialty, and booking channels with verified partner onboarding.",
        badge="Beauty Creator",
        icon="sparkles",
        accent="rose",
        ref_prefix="MUA",
        perks=["Bridal & glam ready", "Instagram showcase", "Instant verification", "Zero hidden fees"],
        fields=[
            OnboardingFieldDef(
                name="name",
                label="Artist Full Name",
                type=FieldType.TEXT,
                required=True,
                placeholder="Priya Verma",
                section="core",
                min_length=2,
                max_length=120,
                auto_complete="name",
            ),
            OnboardingFieldDef(
                name="email",
                label="Email Address",
                type=FieldType.EMAIL,
                required=True,
                placeholder="priya@glamstudio.in",
                section="core",
                auto_complete="email",
            ),
            OnboardingFieldDef(
                name="phone",
                label="Phone Number",
                type=FieldType.TEL,
                required=True,
                placeholder="+91 98765 43210",
                section="core",
                max_length=20,
                auto_complete="tel",
            ),
            OnboardingFieldDef(
                name="business_name",
                label="Brand / Studio Name",
                type=FieldType.TEXT,
                required=True,
                placeholder="Priya Glam Studio",
                section="core",
                min_length=2,
                max_length=150,
                auto_complete="organization",
            ),
            OnboardingFieldDef(
                name="specialty",
                label="Makeup Specialty",
                type=FieldType.SELECT,
                required=True,
                placeholder="Select your primary specialty",
                section="details",
                options=[
                    "Bridal Makeup",
                    "Party & Glam",
                    "HD / Airbrush",
                    "Editorial & Fashion",
                    "All-Rounder Artist",
                ],
            ),
            OnboardingFieldDef(
                name="city",
                label="Base City / Service Area",
                type=FieldType.TEXT,
                required=True,
                placeholder="Mumbai, Maharashtra",
                section="details",
                min_length=2,
                max_length=120,
            ),
            _whatsapp_field(),
            _instagram_field(),
            _website_field("https://yourportfolio.com"),
        ],
    ),
    "salon": OnboardingCategoryDef(
        slug="salon",
        group="Beauty & Wellness",
        title="Salon & Spa",
        short_title="Salon",
        tagline="Unisex Salons, Grooming Lounges & Luxury Spas",
        description="Onboard your salon or spa branch, highlight your capacity, and go live as a verified partner.",
        badge="Salon Partner",
        icon="scissors",
        accent="violet",
        ref_prefix="SLN",
        perks=["Branch-ready profile", "WhatsApp bookings", "Instant verification", "Zero hidden fees"],
        fields=[
            OnboardingFieldDef(
                name="name",
                label="Owner / Manager Name",
                type=FieldType.TEXT,
                required=True,
                placeholder="Riya Kapoor",
                section="core",
                min_length=2,
                max_length=120,
                auto_complete="name",
            ),
            OnboardingFieldDef(
                name="email",
                label="Email Address",
                type=FieldType.EMAIL,
                required=True,
                placeholder="owner@velvetsalon.in",
                section="core",
                auto_complete="email",
            ),
            OnboardingFieldDef(
                name="phone",
                label="Phone Number",
                type=FieldType.TEL,
                required=True,
                placeholder="+91 98765 43210",
                section="core",
                max_length=20,
                auto_complete="tel",
            ),
            OnboardingFieldDef(
                name="business_name",
                label="Salon / Spa Name",
                type=FieldType.TEXT,
                required=True,
                placeholder="Velvet Crown Salon & Spa",
                section="core",
                min_length=2,
                max_length=150,
                auto_complete="organization",
            ),
            OnboardingFieldDef(
                name="salon_type",
                label="Salon Category",
                type=FieldType.SELECT,
                required=True,
                placeholder="Select salon type",
                section="details",
                options=[
                    "Unisex Salon",
                    "Men's Grooming Lounge",
                    "Women's Beauty Parlour",
                    "Luxury Spa & Wellness",
                    "Hair & Nail Studio",
                ],
            ),
            OnboardingFieldDef(
                name="city",
                label="City & Locality",
                type=FieldType.TEXT,
                required=True,
                placeholder="Indiranagar, Bengaluru",
                section="details",
                min_length=2,
                max_length=120,
            ),
            OnboardingFieldDef(
                name="chairs_count",
                label="Approx. Chairs / Stations",
                type=FieldType.NUMBER,
                required=False,
                placeholder="e.g. 8",
                section="details",
                min_value=1,
                max_value=500,
            ),
            _whatsapp_field(),
            _instagram_field(),
            _website_field("https://yoursalon.com"),
        ],
    ),
    "gym": OnboardingCategoryDef(
        slug="gym",
        group="Fitness",
        title="Gym & Fitness Studio",
        short_title="Gym",
        tagline="Gyms, CrossFit, Yoga & Personal Training",
        description="Get your fitness brand verified with branch details, training focus, and direct inquiry channels.",
        badge="Fitness Partner",
        icon="dumbbell",
        accent="emerald",
        ref_prefix="GYM",
        perks=["Multi-branch ready", "Verified badge", "Instant activation", "Zero hidden fees"],
        fields=[
            OnboardingFieldDef(
                name="name",
                label="Owner / Head Coach Name",
                type=FieldType.TEXT,
                required=True,
                placeholder="Arjun Malhotra",
                section="core",
                min_length=2,
                max_length=120,
                auto_complete="name",
            ),
            OnboardingFieldDef(
                name="email",
                label="Email Address",
                type=FieldType.EMAIL,
                required=True,
                placeholder="arjun@ironpulse.in",
                section="core",
                auto_complete="email",
            ),
            OnboardingFieldDef(
                name="phone",
                label="Phone Number",
                type=FieldType.TEL,
                required=True,
                placeholder="+91 98765 43210",
                section="core",
                max_length=20,
                auto_complete="tel",
            ),
            OnboardingFieldDef(
                name="business_name",
                label="Gym / Studio Name",
                type=FieldType.TEXT,
                required=True,
                placeholder="IronPulse Fitness Club",
                section="core",
                min_length=2,
                max_length=150,
                auto_complete="organization",
            ),
            OnboardingFieldDef(
                name="fitness_type",
                label="Training Focus",
                type=FieldType.SELECT,
                required=True,
                placeholder="Select fitness category",
                section="details",
                options=[
                    "Unisex Gym",
                    "CrossFit / Functional",
                    "Yoga & Pilates",
                    "Personal Training Studio",
                    "Martial Arts / MMA",
                    "Dance Fitness",
                ],
            ),
            OnboardingFieldDef(
                name="city",
                label="City & Locality",
                type=FieldType.TEXT,
                required=True,
                placeholder="Bandra West, Mumbai",
                section="details",
                min_length=2,
                max_length=120,
            ),
            OnboardingFieldDef(
                name="branches_count",
                label="Number of Branches",
                type=FieldType.NUMBER,
                required=False,
                placeholder="e.g. 2",
                section="details",
                min_value=1,
                max_value=200,
            ),
            _whatsapp_field(),
            _instagram_field(),
            _website_field("https://yourgym.com"),
        ],
    ),
    "photography": OnboardingCategoryDef(
        slug="photography",
        group="Creative",
        title="Photography Studio",
        short_title="Photography",
        tagline="Wedding, Fashion, Product & Event Photographers",
        description="Register your photography brand with portfolio links, specialty focus, and verified status.",
        badge="Creative Studio",
        icon="camera",
        accent="amber",
        ref_prefix="PHT",
        perks=["Portfolio link ready", "Direct client leads", "Instant verification", "Zero hidden fees"],
        fields=[
            OnboardingFieldDef(
                name="name",
                label="Photographer / Owner Name",
                type=FieldType.TEXT,
                required=True,
                placeholder="Kabir Nair",
                section="core",
                min_length=2,
                max_length=120,
                auto_complete="name",
            ),
            OnboardingFieldDef(
                name="email",
                label="Email Address",
                type=FieldType.EMAIL,
                required=True,
                placeholder="kabir@lumenframes.in",
                section="core",
                auto_complete="email",
            ),
            OnboardingFieldDef(
                name="phone",
                label="Phone Number",
                type=FieldType.TEL,
                required=True,
                placeholder="+91 98765 43210",
                section="core",
                max_length=20,
                auto_complete="tel",
            ),
            OnboardingFieldDef(
                name="business_name",
                label="Studio / Brand Name",
                type=FieldType.TEXT,
                required=True,
                placeholder="Lumen Frames Studio",
                section="core",
                min_length=2,
                max_length=150,
                auto_complete="organization",
            ),
            OnboardingFieldDef(
                name="photography_type",
                label="Photography Specialty",
                type=FieldType.SELECT,
                required=True,
                placeholder="Select specialty",
                section="details",
                options=[
                    "Wedding & Pre-Wedding",
                    "Portrait & Fashion",
                    "Product & Commercial",
                    "Events & Corporate",
                    "Newborn & Maternity",
                ],
            ),
            OnboardingFieldDef(
                name="city",
                label="Base City",
                type=FieldType.TEXT,
                required=True,
                placeholder="Jaipur, Rajasthan",
                section="details",
                min_length=2,
                max_length=120,
            ),
            _whatsapp_field(),
            _instagram_field(),
            _website_field("https://yourportfolio.com"),
        ],
    ),
    "coaching": OnboardingCategoryDef(
        slug="coaching",
        group="Education",
        title="Coaching & Academy",
        short_title="Coaching",
        tagline="Tuition Centres, Exam Coaching & Skill Academies",
        description="Onboard your institute or academy with course domain, location, and verified partner badge.",
        badge="Education Partner",
        icon="graduation",
        accent="indigo",
        ref_prefix="ACD",
        perks=["Institute verified", "Student inquiry ready", "Instant activation", "Zero hidden fees"],
        fields=[
            OnboardingFieldDef(
                name="name",
                label="Director / Founder Name",
                type=FieldType.TEXT,
                required=True,
                placeholder="Neha Kulkarni",
                section="core",
                min_length=2,
                max_length=120,
                auto_complete="name",
            ),
            OnboardingFieldDef(
                name="email",
                label="Email Address",
                type=FieldType.EMAIL,
                required=True,
                placeholder="hello@apexacademy.in",
                section="core",
                auto_complete="email",
            ),
            OnboardingFieldDef(
                name="phone",
                label="Phone Number",
                type=FieldType.TEL,
                required=True,
                placeholder="+91 98765 43210",
                section="core",
                max_length=20,
                auto_complete="tel",
            ),
            OnboardingFieldDef(
                name="business_name",
                label="Institute / Academy Name",
                type=FieldType.TEXT,
                required=True,
                placeholder="Apex Learning Academy",
                section="core",
                min_length=2,
                max_length=150,
                auto_complete="organization",
            ),
            OnboardingFieldDef(
                name="course_domain",
                label="Primary Domain",
                type=FieldType.SELECT,
                required=True,
                placeholder="Select teaching domain",
                section="details",
                options=[
                    "Competitive Exams",
                    "School Tuition (K-12)",
                    "Coding & Tech Skills",
                    "Music, Dance & Arts",
                    "Languages & Spoken English",
                    "Sports Academy",
                ],
            ),
            OnboardingFieldDef(
                name="city",
                label="City & Area",
                type=FieldType.TEXT,
                required=True,
                placeholder="Pune, Maharashtra",
                section="details",
                min_length=2,
                max_length=120,
            ),
            _whatsapp_field(),
            _website_field("https://youracademy.com"),
        ],
    ),
}


def get_category_def(slug: str) -> Optional[OnboardingCategoryDef]:
    return ONBOARDING_CATEGORIES.get((slug or "").strip().lower())


def list_category_defs() -> List[OnboardingCategoryDef]:
    return list(ONBOARDING_CATEGORIES.values())
