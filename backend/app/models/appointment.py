"""
backend/app/models/appointment.py
Intarasale.ai — v2

Changes:
  - Added AppointmentType enum: "whatsapp" | "walk_in"
  - walk_in = customer wants to visit the office in person
    (booked manually by staff from dashboard, or via AI flow)
  - whatsapp = registration/consultation fully via WhatsApp (original)
  - appointment_type defaults to "whatsapp" for backward compat
  - Added staff_notes: internal notes visible only to staff, not sent to customer
"""
import uuid
from datetime import datetime
from sqlalchemy import String, DateTime, ForeignKey, Text, Integer, Numeric, Boolean
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy import Enum as SAEnum
import enum
from decimal import Decimal

from app.database import Base



class AppointmentType(str, enum.Enum):
    WHATSAPP = "whatsapp"   # full registration via WhatsApp AI funnel
    WALK_IN  = "walk_in"    # customer wants to visit the office in person


class AppointmentStatus(str, enum.Enum):
    PENDING   = "pending"
    CONFIRMED = "confirmed"
    DONE      = "done"
    CANCELLED = "cancelled"


class PaymentStatus(str, enum.Enum):
    PENDING             = "pending"
    SCREENSHOT_RECEIVED = "screenshot_received"
    PAID                = "paid"
    FREE                = "free"
    COD                 = "cod"


class Appointment(Base):
    __tablename__ = "appointments"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)

    business_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("businesses.id", ondelete="CASCADE"), nullable=False
    )
    customer_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("customers.id", ondelete="CASCADE"), nullable=False
    )
    conversation_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("conversations.id", ondelete="SET NULL"), nullable=True
    )

    # ── Appointment type ──────────────────────────────────────────────────────
    appointment_type: Mapped[AppointmentType] = mapped_column(
        SAEnum(AppointmentType, values_callable=lambda x: [e.value for e in x], name="appointmenttype"),
        default=AppointmentType.WHATSAPP,
        nullable=False,
    )

    service_name:     Mapped[str]      = mapped_column(String(255), nullable=False)
    scheduled_at:     Mapped[datetime] = mapped_column(DateTime, nullable=True)
    duration_minutes: Mapped[int]      = mapped_column(Integer, nullable=True)

    status: Mapped[AppointmentStatus] = mapped_column(
        SAEnum(AppointmentStatus, values_callable=lambda x: [e.value for e in x], name="appointmentstatus"),
        default=AppointmentStatus.PENDING,
        nullable=False,
    )

    # ── Payment fields ────────────────────────────────────────────────────────
    payment_amount:         Mapped[Decimal]  = mapped_column(Numeric(12, 2), nullable=True)
    payment_method:         Mapped[str]      = mapped_column(String(50), nullable=True)
    payment_status:         Mapped[PaymentStatus] = mapped_column(
        SAEnum(PaymentStatus, values_callable=lambda x: [e.value for e in x], name="paymentstatus"),
        default=PaymentStatus.PENDING,
        nullable=False,
    )
    payment_screenshot_url: Mapped[str]      = mapped_column(Text, nullable=True)
    payment_confirmed_at:   Mapped[datetime] = mapped_column(DateTime, nullable=True)

    # Legacy price field
    price: Mapped[str] = mapped_column(String(100), nullable=True)

    customer_name:  Mapped[str] = mapped_column(String(255), nullable=True)
    customer_phone: Mapped[str] = mapped_column(String(50),  nullable=True)
    notes:          Mapped[str] = mapped_column(Text, nullable=True)

    # Internal staff notes — NOT sent to customer via WhatsApp
    staff_notes: Mapped[str] = mapped_column(Text, nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    business:     Mapped["Business"]      = relationship("Business",     back_populates="appointments")
    customer:     Mapped["Customer"]      = relationship("Customer")
    conversation: Mapped["Conversation"]  = relationship("Conversation")

# ── Reminder tracking ─────────────────────────────────────────────────────
    reminder_24h_sent: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    reminder_1h_sent:  Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
