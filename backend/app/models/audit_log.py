"""
backend/app/models/audit_log.py
IntaraSales.ai — NEW FILE

Immutable audit trail for all price changes, status updates, and
escalation events. Never modify rows — only INSERT.

Schema design decisions:
  - entity_type + entity_id = polymorphic pointer (orders, appointments,
    promotions, products, conversations)
  - actor = "system" | "ai_agent" | "business_owner" | business.name
  - old_value / new_value = JSON strings so any field change is loggable
  - business_id is always set so per-tenant queries are fast
"""
import uuid
import enum
from datetime import datetime
from sqlalchemy import String, DateTime, Text, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy import Enum as SAEnum

from app.database import Base


class AuditEventType(str, enum.Enum):
    # Price / promotion events
    PRICE_CHANGED           = "price_changed"
    PROMOTION_APPLIED       = "promotion_applied"
    PROMOTION_EXPIRED       = "promotion_expired"

    # Order / appointment events
    ORDER_STATUS_CHANGED    = "order_status_changed"
    ORDER_CREATED           = "order_created"
    PAYMENT_CONFIRMED       = "payment_confirmed"
    PAYMENT_SCREENSHOT      = "payment_screenshot_received"

    # Escalation events
    ESCALATION_TRIGGERED    = "escalation_triggered"
    ESCALATION_RESOLVED     = "escalation_resolved"
    HUMAN_TAKEOVER          = "human_takeover"

    # Conversation events
    CONVERSATION_SUMMARIZED = "conversation_summarized"

    # Generic
    FIELD_UPDATED           = "field_updated"


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )

    # ── Tenant scope ──────────────────────────────────────────────────────
    business_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("businesses.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # ── What changed ──────────────────────────────────────────────────────
    event_type: Mapped[AuditEventType] = mapped_column(
        SAEnum(
            AuditEventType,
            values_callable=lambda x: [e.value for e in x],
            name="auditeventtype",
        ),
        nullable=False,
        index=True,
    )

    # Polymorphic pointer — e.g. entity_type="order", entity_id=<uuid>
    entity_type: Mapped[str] = mapped_column(String(50), nullable=False)
    entity_id:   Mapped[str] = mapped_column(String(36), nullable=True)

    # ── Change detail ─────────────────────────────────────────────────────
    # JSON-serialised before/after values, e.g.:
    #   old_value = '{"total_amount": 150000}'
    #   new_value = '{"total_amount": 120000}'
    old_value: Mapped[str] = mapped_column(Text, nullable=True)
    new_value: Mapped[str] = mapped_column(Text, nullable=True)

    # Human-readable description for the dashboard activity feed
    description: Mapped[str] = mapped_column(Text, nullable=False)

    # ── Who did it ────────────────────────────────────────────────────────
    # "system" | "ai_agent" | "business_owner" | "staff:<name>"
    actor: Mapped[str] = mapped_column(String(100), default="system", nullable=False)

    # Optional link to the conversation that caused the event
    conversation_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("conversations.id", ondelete="SET NULL"),
        nullable=True,
    )

    # ── Extra data ────────────────────────────────────────────────────────
    # Extra JSON blob — escalation reason, frustration score, etc.
    # NOTE: Cannot use 'metadata' — reserved by SQLAlchemy DeclarativeBase.
    extra_data: Mapped[str] = mapped_column(Text, nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, nullable=False, index=True
    )

    # ── Relationships ─────────────────────────────────────────────────────
    business: Mapped["Business"] = relationship("Business", back_populates="audit_logs")

    # ── Factory helpers ───────────────────────────────────────────────────

    @classmethod
    def price_change(
        cls,
        business_id: uuid.UUID,
        entity_type: str,
        entity_id: str,
        old_price: float,
        new_price: float,
        reason: str = "",
        actor: str = "system",
        conversation_id: uuid.UUID | None = None,
    ) -> "AuditLog":
        import json
        return cls(
            id=uuid.uuid4(),
            business_id=business_id,
            event_type=AuditEventType.PRICE_CHANGED,
            entity_type=entity_type,
            entity_id=entity_id,
            old_value=json.dumps({"price": old_price}),
            new_value=json.dumps({"price": new_price}),
            description=(
                f"Harga berubah dari Rp {old_price:,.0f} → Rp {new_price:,.0f}"
                + (f". Alasan: {reason}" if reason else "")
            ),
            actor=actor,
            conversation_id=conversation_id,
        )

    @classmethod
    def escalation(
        cls,
        business_id: uuid.UUID,
        conversation_id: uuid.UUID,
        reason: str,
        frustration_score: int,
        customer_phone: str,
        actor: str = "ai_agent",
    ) -> "AuditLog":
        import json
        return cls(
            id=uuid.uuid4(),
            business_id=business_id,
            event_type=AuditEventType.ESCALATION_TRIGGERED,
            entity_type="conversation",
            entity_id=str(conversation_id),
            description=f"Eskalasi ke pemilik bisnis. Alasan: {reason}",
            actor=actor,
            conversation_id=conversation_id,
            extra_data=json.dumps({
                "frustration_score": frustration_score,
                "customer_phone": customer_phone,
                "reason": reason,
            }),
        )

    @classmethod
    def status_change(
        cls,
        business_id: uuid.UUID,
        entity_type: str,
        entity_id: str,
        old_status: str,
        new_status: str,
        actor: str = "system",
        conversation_id: uuid.UUID | None = None,
    ) -> "AuditLog":
        import json
        return cls(
            id=uuid.uuid4(),
            business_id=business_id,
            event_type=AuditEventType.ORDER_STATUS_CHANGED,
            entity_type=entity_type,
            entity_id=entity_id,
            old_value=json.dumps({"status": old_status}),
            new_value=json.dumps({"status": new_status}),
            description=f"Status berubah: {old_status} → {new_status}",
            actor=actor,
            conversation_id=conversation_id,
        )