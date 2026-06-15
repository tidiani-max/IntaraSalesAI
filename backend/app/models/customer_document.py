"""
app/models/customer_document.py
Intarasale.ai — NEW FILE

Stores all customer-uploaded documents received via WhatsApp:
  - Passport biodata page
  - KTP (Indonesian national ID)
  - BPJS health insurance card
  - Family card (Kartu Keluarga)
  - Down payment receipts / transfer screenshots
  - Any other document

Each document is linked to business + customer + conversation + (optionally) order.
Human agents verify documents via the dashboard by setting is_verified = True.
"""
import uuid
import enum
from datetime import datetime
from sqlalchemy import String, DateTime, ForeignKey, Text, Boolean
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy import Enum as SAEnum

from app.database import Base


class DocumentType(str, enum.Enum):
    PASSPORT        = "passport"         # foto halaman biodata paspor
    KTP             = "ktp"              # Kartu Tanda Penduduk
    BPJS            = "bpjs"             # BPJS Kesehatan card
    FAMILY_CARD     = "kartu_keluarga"   # Kartu Keluarga
    DP_RECEIPT      = "dp_receipt"       # bukti transfer uang muka
    FULL_RECEIPT    = "full_receipt"     # bukti pelunasan
    VACCINATION     = "vaccination"      # sertifikat vaksin (meningitis wajib haji)
    OTHER           = "other"            # dokumen lain


class CustomerDocument(Base):
    __tablename__ = "customer_documents"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )

    # ── Foreign keys ──────────────────────────────────────────────────────
    business_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("businesses.id", ondelete="CASCADE"), nullable=False
    )
    customer_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("customers.id", ondelete="CASCADE"), nullable=False
    )
    conversation_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("conversations.id", ondelete="SET NULL"), nullable=True
    )
    # Linked to a specific order/registration once one is created
    order_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("orders.id", ondelete="SET NULL"), nullable=True
    )

    # ── Document data ─────────────────────────────────────────────────────
    document_type: Mapped[DocumentType] = mapped_column(
        SAEnum(DocumentType, values_callable=lambda x: [e.value for e in x], name="documenttype"),
        nullable=False,
        default=DocumentType.OTHER,
    )

    # Stored as a base64 data URI (e.g. "data:image/jpeg;base64,...")
    # or a public URL if file hosting is configured.
    file_url: Mapped[str] = mapped_column(Text, nullable=False)

    # Original WhatsApp media ID (for audit trail)
    whatsapp_media_id: Mapped[str] = mapped_column(String(255), nullable=True)

    # ── Verification ──────────────────────────────────────────────────────
    is_verified:  Mapped[bool]     = mapped_column(Boolean, default=False)
    verified_by:  Mapped[str]      = mapped_column(String(255), nullable=True)   # agent email/name
    verified_at:  Mapped[datetime] = mapped_column(DateTime, nullable=True)
    reject_reason: Mapped[str]     = mapped_column(Text, nullable=True)

    # ── Notes ─────────────────────────────────────────────────────────────
    # e.g. "Passport expires 2026-01" or "Blurry — asked customer to resend"
    notes: Mapped[str] = mapped_column(Text, nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # ── Relationships ─────────────────────────────────────────────────────
    business:     Mapped["Business"]      = relationship("Business",      back_populates="documents")
    customer:     Mapped["Customer"]      = relationship("Customer",      back_populates="documents")
    conversation: Mapped["Conversation"]  = relationship("Conversation",  back_populates="documents")
    order:        Mapped["Order"]         = relationship("Order",         back_populates="documents")