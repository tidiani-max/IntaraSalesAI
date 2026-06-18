"""
app/models/business.py
Intarasale.ai — v2
Changes:
  - Added BusinessType.TRAVEL_PACKAGES for Hajj/Umrah agencies
  - customer_language default corrected to "indonesian"
  - Added subscription fields: trial_ends_at, subscription_status,
    subscription_expires_at, midtrans_order_id
  - Subscription/audit timestamps are now timezone-aware (UTC)
"""
import uuid
from datetime import datetime, timezone
from sqlalchemy import String, DateTime, Text, Boolean
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy import Enum as SAEnum
import enum

from app.database import Base
from app.database import Base
from app.models.password_reset import PasswordReset  # 👈 ADD THIS LINE

class BusinessType(str, enum.Enum):
    PRODUCTS_SELLER     = "products_seller"
    SERVICE_INFORMATION = "service_information"
    FNB                 = "fnb"
    TRANSPORT           = "transport"
    HEALTH              = "health"
    EDUCATION           = "education"
    REAL_ESTATE         = "real_estate"
    EVENTS              = "events"
    TRAVEL_PACKAGES     = "travel_packages"
    CUSTOM              = "custom"


class BusinessStatus(str, enum.Enum):
    NOT_CONNECTED = "not_connected"
    CONNECTED     = "connected"
    SUSPENDED     = "suspended"


class SubscriptionStatus(str, enum.Enum):
    TRIAL      = "trial"       # within 7-day free trial
    ACTIVE     = "active"      # paid and active
    EXPIRED    = "expired"     # trial or subscription ended, not paid
    SUSPENDED  = "suspended"   # payment failed / overdue


class Business(Base):
    __tablename__ = "businesses"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    phone_number: Mapped[str] = mapped_column(String(20), unique=True, nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=True)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)

    business_type: Mapped[BusinessType] = mapped_column(
        SAEnum(BusinessType, values_callable=lambda x: [e.value for e in x], name="businesstype"),
        default=BusinessType.PRODUCTS_SELLER,
        nullable=False,
    )

    evolution_instance_id: Mapped[str] = mapped_column(String(255), nullable=True, unique=True)

    whatsapp_phone_number_id: Mapped[str] = mapped_column(String(255), nullable=True, unique=True)
    whatsapp_access_token: Mapped[str] = mapped_column(Text, nullable=True)
    whatsapp_connected: Mapped[bool] = mapped_column(Boolean, default=False)
    whatsapp_business_phone: Mapped[str] = mapped_column(String(20), nullable=True)

    status: Mapped[BusinessStatus] = mapped_column(
        SAEnum(BusinessStatus, values_callable=lambda x: [e.value for e in x], name="businessstatus"),
        default=BusinessStatus.NOT_CONNECTED,
        nullable=False,
    )
    coupons_enabled: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    description: Mapped[str] = mapped_column(Text, nullable=True)
    faq: Mapped[str] = mapped_column(Text, nullable=True)
    payment_instructions: Mapped[str] = mapped_column(Text, nullable=True)
    ai_tone: Mapped[str] = mapped_column(String(100), default="professional", nullable=True)

    # ── Payment settings ──────────────────────────────────────────────────────
    accept_cod: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    # ── Subscription fields ───────────────────────────────────────────────────
    subscription_status: Mapped[SubscriptionStatus] = mapped_column(
        SAEnum(SubscriptionStatus, values_callable=lambda x: [e.value for e in x], name="subscriptionstatus"),
        default=SubscriptionStatus.TRIAL,
        nullable=False,
    )


    # ── Appointment reminders ─────────────────────────────────────────────────
    reminders_enabled:    Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    reminder_24h_enabled: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    reminder_1h_enabled:  Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    # ── Owner contact for escalation alerts ───────────────────────────────
    # Personal WhatsApp of the business owner (separate from the public
    # business number). Used only for system alerts (escalations, etc.)
    # Format: international digits, e.g. "6281234567890"
    owner_whatsapp_phone: Mapped[str] = mapped_column(
        String(30), nullable=True
    )

    # NOTE: timezone=True so these compare correctly against
    # datetime.now(timezone.utc) used throughout subscription.py
    trial_ends_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=True)
    subscription_expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=True)
    # Last Midtrans order_id so we can track payment status
    midtrans_order_id: Mapped[str] = mapped_column(String(255), nullable=True)

    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )
# ── Relationships ─────────────────────────────────────────────────────────
    products:       Mapped[list["Product"]]          = relationship("Product",          back_populates="business", cascade="all, delete-orphan")
    customers:      Mapped[list["Customer"]]         = relationship("Customer",         back_populates="business", cascade="all, delete-orphan")
    orders:         Mapped[list["Order"]]            = relationship("Order",            back_populates="business", cascade="all, delete-orphan")
    conversations:  Mapped[list["Conversation"]]     = relationship("Conversation",     back_populates="business", cascade="all, delete-orphan")
    appointments:   Mapped[list["Appointment"]]      = relationship("Appointment",      back_populates="business", cascade="all, delete-orphan")
    promotions:     Mapped[list["Promotion"]]        = relationship("Promotion",        back_populates="business", cascade="all, delete-orphan")
    documents:      Mapped[list["CustomerDocument"]] = relationship("CustomerDocument", back_populates="business", cascade="all, delete-orphan")
    password_resets: Mapped[list["PasswordReset"]]   = relationship("PasswordReset",   back_populates="business", cascade="all, delete-orphan")  # 👈 ADD THIS LINE
    audit_logs: Mapped[list["AuditLog"]] = relationship(
        "AuditLog", back_populates="business", cascade="all, delete-orphan"
    )
    coupons: Mapped[list["Coupon"]] = relationship("Coupon", back_populates="business", cascade="all, delete-orphan")
