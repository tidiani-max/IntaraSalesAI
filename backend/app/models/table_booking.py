"""
backend/app/models/table_booking.py
Intara Sales AI — v2

Model for restaurant/FnB table reservations.
- No payment fields (unlike appointments)
- Tracks party size, reservation time, status
- Sends WhatsApp confirmations on confirm/cancel
"""
import uuid
from datetime import datetime, date, time
from sqlalchemy import String, DateTime, ForeignKey, Text, Integer, Date, Time, Boolean
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy import Enum as SAEnum
import enum

from app.database import Base


class TableBookingStatus(str, enum.Enum):
    PENDING   = "pending"
    CONFIRMED = "confirmed"
    DONE      = "done"
    CANCELLED = "cancelled"


class TableBooking(Base):
    __tablename__ = "table_bookings"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)

    business_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("businesses.id", ondelete="CASCADE"), nullable=False
    )
    customer_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("customers.id", ondelete="SET NULL"), nullable=True
    )
    conversation_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("conversations.id", ondelete="SET NULL"), nullable=True
    )

    # ── Reservation details ───────────────────────────────────────────────────
    customer_name:     Mapped[str] = mapped_column(String(255), nullable=False)
    customer_phone:    Mapped[str] = mapped_column(String(50), nullable=False)
    party_size:        Mapped[int] = mapped_column(Integer, nullable=False)
    reservation_date:  Mapped[date] = mapped_column(Date, nullable=False)
    reservation_time:  Mapped[str] = mapped_column(String(5), nullable=False)  # HH:mm format

    status: Mapped[TableBookingStatus] = mapped_column(
        SAEnum(TableBookingStatus, values_callable=lambda x: [e.value for e in x], name="tablebookingstatus"),
        default=TableBookingStatus.PENDING,
        nullable=False,
    )

    notes: Mapped[str] = mapped_column(Text, nullable=True)

    # Internal staff notes — NOT sent to customer via WhatsApp
    staff_notes: Mapped[str] = mapped_column(Text, nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    business: Mapped["Business"] = relationship("Business", back_populates="table_bookings")
    customer: Mapped["Customer"] = relationship("Customer")
    conversation: Mapped["Conversation"] = relationship("Conversation")