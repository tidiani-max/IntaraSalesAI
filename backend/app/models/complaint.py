"""
app/models/complaint.py
Intarasale.ai — NEW FILE

Stores customer complaints received via WhatsApp, for ANY business type
(not gated by the capability matrix in app/services/capabilities.py — every
business, regardless of products_seller/fnb/health/travel_packages/etc.,
can receive complaints).

A complaint can arrive as:
  - Plain text ("barang yang saya terima rusak") → Claude tags it with
    [KOMPLAIN: kategori=...| deskripsi=...] in the chat reply (see
    ai_service._build_static_block + message_processor._parse_komplain_tag).
  - A photo with a complaint caption (e.g. damaged product photo) → Claude
    Vision classifies it as [GAMBAR: komplain] (see
    ai_service.analyze_image_message + message_processor.process_image_message).

Business owners review/resolve complaints from the dashboard
(Conversations → Komplain tab, plus the summary in /dashboard/analytics).
"""
import uuid
import enum
from datetime import datetime
from sqlalchemy import String, DateTime, ForeignKey, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy import Enum as SAEnum

from app.database import Base


class ComplaintCategory(str, enum.Enum):
    PRODUK     = "produk"       # barang rusak / cacat / tidak sesuai
    PENGIRIMAN = "pengiriman"   # keterlambatan, salah alamat, kurir
    PELAYANAN  = "pelayanan"    # sikap staf, respon lambat, dll
    PEMBAYARAN = "pembayaran"   # masalah transfer / refund / kembalian
    LAINNYA    = "lainnya"      # lainnya / tidak terklasifikasi


class ComplaintStatus(str, enum.Enum):
    OPEN        = "open"          # baru masuk, belum ditangani
    IN_PROGRESS = "in_progress"   # sedang ditindaklanjuti
    RESOLVED    = "resolved"      # selesai
    DISMISSED   = "dismissed"     # ditolak / tidak valid


class Complaint(Base):
    __tablename__ = "complaints"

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
    # Optional link to the order being complained about, if any.
    # NOTE: deliberately NOT back_populated from Order (Order model wasn't
    # part of the file dump this was built from) — one-directional is fine.
    order_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("orders.id", ondelete="SET NULL"), nullable=True
    )

    # ── Complaint content ───────────────────────────────────────────────────
    category: Mapped[ComplaintCategory] = mapped_column(
        SAEnum(ComplaintCategory, values_callable=lambda x: [e.value for e in x], name="complaintcategory"),
        nullable=False,
        default=ComplaintCategory.LAINNYA,
    )
    description: Mapped[str] = mapped_column(Text, nullable=False)

    # Optional photo evidence — same storage pattern as CustomerDocument
    # (base64 data URI or Cloudinary URL via storage_service.py).
    image_url:         Mapped[str] = mapped_column(Text, nullable=True)
    whatsapp_media_id: Mapped[str] = mapped_column(String(255), nullable=True)

    # ── Resolution ───────────────────────────────────────────────────────────
    status: Mapped[ComplaintStatus] = mapped_column(
        SAEnum(ComplaintStatus, values_callable=lambda x: [e.value for e in x], name="complaintstatus"),
        default=ComplaintStatus.OPEN,
        nullable=False,
    )
    resolution_notes: Mapped[str]      = mapped_column(Text, nullable=True)
    resolved_by:      Mapped[str]      = mapped_column(String(255), nullable=True)  # business/agent name
    resolved_at:      Mapped[datetime] = mapped_column(DateTime, nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # ── Relationships ─────────────────────────────────────────────────────
    business:     Mapped["Business"]     = relationship("Business",     back_populates="complaints")
    customer:     Mapped["Customer"]     = relationship("Customer",     back_populates="complaints")
    conversation: Mapped["Conversation"] = relationship("Conversation", back_populates="complaints")
    order:        Mapped["Order"]        = relationship("Order")