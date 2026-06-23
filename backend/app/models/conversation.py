"""
app/models/conversation.py
Intarasale.ai — v2
Changes:
  - Full multi-stage state machine for Hajj/Umrah funnel
  - collected_data: JSON field to persist partial form progress between sessions
  - documents_checklist: tracks which docs have been received
"""
import uuid
from datetime import datetime
from sqlalchemy import String, DateTime, ForeignKey, Text, Boolean, Integer
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy import Enum as SAEnum
import enum



from app.database import Base


class ConversationState(str, enum.Enum):
    # ── Universal states ──────────────────────────────────────────────────
    BROWSING            = "browsing"
    AWAITING_PAYMENT    = "awaiting_payment"
    PAYMENT_VERIFICATION = "payment_verification"
    COMPLETED           = "completed"
    HUMAN_TAKEOVER      = "human_takeover"

    # ── Travel / Hajj & Umrah funnel states ───────────────────────────────
    # Used when business_type = TRAVEL_PACKAGES
    CONSULTATION           = "consultation"           # customer asking about packages
    PACKAGE_SELECTED       = "package_selected"       # customer chose a specific package
    REGISTRANT_INFO        = "registrant_info"        # collecting name, DOB, address, etc.
    DOCUMENT_COLLECTION    = "document_collection"    # waiting for passport/KTP/BPJS uploads
    DP_PENDING             = "dp_pending"             # payment instructions sent, waiting DP
    DP_SCREENSHOT_RECEIVED = "dp_screenshot_received" # DP proof uploaded, waiting human verify
    HUMAN_VERIFICATION     = "human_verification"     # agent manually reviewing docs + payment


class Conversation(Base):
    __tablename__ = "conversations"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    business_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("businesses.id", ondelete="CASCADE"), nullable=False
    )
    customer_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("customers.id", ondelete="CASCADE"), nullable=False
    )

    state: Mapped[ConversationState] = mapped_column(
        SAEnum(ConversationState, values_callable=lambda x: [e.value for e in x], name="conversationstate"),
        default=ConversationState.BROWSING,
        nullable=False,
    )

    # ── Cart / checkout (used by PRODUCTS_SELLER, FNB) ───────────────────
    pending_cart:  Mapped[str] = mapped_column(Text, nullable=True)
    pending_total: Mapped[str] = mapped_column(String(50), nullable=True)

    # ── Travel funnel persistent state ───────────────────────────────────
    # JSON blob — survives multi-day conversations.
    # Schema example:
    # {
    #   "package_name": "Paket Umrah Reguler Apr 2026",
    #   "package_id": "uuid-...",
    #   "registrant_name": "Budi Santoso",
    #   "registrant_phone": "08123456789",
    #   "registrant_dob": "1980-05-12",
    #   "registrant_address": "Jl. Merdeka No.5, Jakarta",
    #   "num_passengers": 2,
    #   "docs_received": ["passport", "ktp"],
    #   "docs_required": ["passport", "ktp", "bpjs"],
    #   "dp_amount": 5000000,
    #   "dp_confirmed": false
    # }
    collected_data: Mapped[str] = mapped_column(Text, nullable=True)

    # ── Conversation summary buffer ───────────────────────────────────────
    # Updated every SUMMARY_INTERVAL messages by conversation_summary_service.
    # Prepended to context so Claude always has full history.
    summary: Mapped[str] = mapped_column(Text, nullable=True)
 
    # How many messages were in the conv when summary was last generated.
    # Used to decide when the NEXT summary should trigger.
    summary_message_count: Mapped[int] = mapped_column(
        Integer, default=0, nullable=False
    )
 



    # ── Control flags ─────────────────────────────────────────────────────
    ai_enabled: Mapped[bool] = mapped_column(Boolean, default=True)

    started_at:      Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    last_message_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    # ── Relationships ─────────────────────────────────────────────────────
    business:  Mapped["Business"]      = relationship("Business",  back_populates="conversations")
    customer:  Mapped["Customer"]      = relationship("Customer",  back_populates="conversations")
    messages:  Mapped[list["Message"]] = relationship("Message",   back_populates="conversation", order_by="Message.created_at")
    orders:    Mapped[list["Order"]]   = relationship("Order",     back_populates="conversation")
    documents: Mapped[list["CustomerDocument"]] = relationship("CustomerDocument", back_populates="conversation")
    complaints: Mapped[list["Complaint"]] = relationship("Complaint", back_populates="conversation")