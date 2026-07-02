"""
app/models/complaint.py
Complaint tracking for Intara Sales AI
"""
import uuid
from datetime import datetime
from sqlalchemy import String, DateTime, ForeignKey, Text, Boolean
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy import Enum as SAEnum
import enum

from app.database import Base


class ComplaintType(str, enum.Enum):
    PAYMENT         = "payment"
    PRODUCT_QUALITY = "product_quality"
    DELIVERY        = "delivery"
    SERVICE         = "service"
    OTHER           = "other"


class ComplaintStatus(str, enum.Enum):
    OPEN          = "open"
    ACKNOWLEDGED  = "acknowledged"
    RESOLVING     = "resolving"
    RESOLVED      = "resolved"
    CLOSED        = "closed"


class ComplaintPriority(str, enum.Enum):
    LOW    = "low"
    MEDIUM = "medium"
    HIGH   = "high"
    URGENT = "urgent"


class Complaint(Base):
    __tablename__ = "complaints"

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
    order_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("orders.id", ondelete="SET NULL"), nullable=True
    )
    appointment_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("appointments.id", ondelete="SET NULL"), nullable=True
    )

    complaint_type: Mapped[ComplaintType] = mapped_column(
        SAEnum(ComplaintType, values_callable=lambda x: [e.value for e in x], name="complainttype"),
        nullable=False,
    )
    subject: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)

    status: Mapped[ComplaintStatus] = mapped_column(
        SAEnum(ComplaintStatus, values_callable=lambda x: [e.value for e in x], name="complaintstatus"),
        default=ComplaintStatus.OPEN,
        nullable=False,
    )

    # ── Customer contact info (may differ from customer record if they prefer email) ──
    customer_name: Mapped[str] = mapped_column(String(255), nullable=True)
    customer_phone: Mapped[str] = mapped_column(String(50), nullable=True)
    customer_email: Mapped[str] = mapped_column(String(255), nullable=True)

    # ── Resolution tracking ────────────────────────────────────────────────────────
    resolution_notes: Mapped[str] = mapped_column(Text, nullable=True)
    priority: Mapped[ComplaintPriority] = mapped_column(
        SAEnum(ComplaintPriority, values_callable=lambda x: [e.value for e in x], name="complaintpriority"),
        default=ComplaintPriority.MEDIUM,
        nullable=False,
    )

    # ── Escalation tracking ────────────────────────────────────────────────────────
    escalated_to_owner: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    escalated_at: Mapped[datetime] = mapped_column(DateTime, nullable=True)

    # ── Timestamps ────────────────────────────────────────────────────────────────
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    resolved_at: Mapped[datetime] = mapped_column(DateTime, nullable=True)

    # ── Relationships ─────────────────────────────────────────────────────────────
    business: Mapped["Business"] = relationship("Business")
    customer: Mapped["Customer"] = relationship("Customer")
    conversation: Mapped["Conversation"] = relationship("Conversation", back_populates="complaints")
    order: Mapped["Order"] = relationship("Order")
    appointment: Mapped["Appointment"] = relationship("Appointment")