"""
app/models/product.py
Intarasale.ai — v2
Changes:
  - Added travel package fields: departure_date, return_date, departure_city,
    hotel_makkah, hotel_madinah, airline, quota_total, quota_remaining, dp_minimum
  - All new fields nullable so existing product types are unaffected
  - effective_stock uses quota_remaining when set (travel context)
  - unit default changed to "pax" (more natural for service/travel context)
"""
import uuid
from datetime import datetime, timezone
from decimal import Decimal
from sqlalchemy import String, DateTime, Text, Numeric, Integer, Boolean, ForeignKey, Date
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID

from app.database import Base


def _now():
    return datetime.now(timezone.utc).replace(tzinfo=None)


class ProductVariant(Base):
    __tablename__ = "product_variants"

    id:         Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    product_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("products.id", ondelete="CASCADE"), nullable=False
    )

    name:       Mapped[str]  = mapped_column(String(100), nullable=False)
    color_hex:  Mapped[str]  = mapped_column(String(10),  nullable=True)
    image_url:  Mapped[str]  = mapped_column(String(500), nullable=True)
    stock:      Mapped[int]  = mapped_column(Integer, default=0, nullable=False)
    sort_order: Mapped[int]  = mapped_column(Integer, default=0, nullable=False)
    is_active:  Mapped[bool] = mapped_column(Boolean, default=True)

    created_at: Mapped[datetime] = mapped_column(DateTime, default=_now)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=_now, onupdate=_now)

    product: Mapped["Product"] = relationship("Product", back_populates="variants")


class Product(Base):
    __tablename__ = "products"

    id:          Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    business_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("businesses.id", ondelete="CASCADE"), nullable=False
    )

    name:        Mapped[str]     = mapped_column(String(255), nullable=False)
    description: Mapped[str]     = mapped_column(Text, nullable=True)
    price:       Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    stock:       Mapped[int]     = mapped_column(Integer, default=0, nullable=False)
    unit:        Mapped[str]     = mapped_column(String(50), default="pax", nullable=True)
    image_url:   Mapped[str]     = mapped_column(String(500), nullable=True)
    is_active:   Mapped[bool]    = mapped_column(Boolean, default=True)

    # ── Travel package fields (all nullable — only for TRAVEL_PACKAGES) ───
    departure_date: Mapped[datetime] = mapped_column(Date, nullable=True)
    return_date:    Mapped[datetime] = mapped_column(Date, nullable=True)
    departure_city: Mapped[str]      = mapped_column(String(100), nullable=True)
    destination:    Mapped[str]      = mapped_column(String(100), nullable=True)
    duration_days:  Mapped[int]      = mapped_column(Integer, nullable=True)

    hotel_makkah:         Mapped[str] = mapped_column(String(255), nullable=True)
    hotel_makkah_rating:  Mapped[int] = mapped_column(Integer, nullable=True)
    hotel_madinah:        Mapped[str] = mapped_column(String(255), nullable=True)
    hotel_madinah_rating: Mapped[int] = mapped_column(Integer, nullable=True)

    airline: Mapped[str] = mapped_column(String(100), nullable=True)

    quota_total:     Mapped[int]     = mapped_column(Integer, nullable=True)
    quota_remaining: Mapped[int]     = mapped_column(Integer, nullable=True)
    dp_minimum:      Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime, default=_now)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=_now, onupdate=_now)

    business:    Mapped["Business"]            = relationship("Business", back_populates="products")
    order_items: Mapped[list["OrderItem"]]     = relationship("OrderItem", back_populates="product")
    variants:    Mapped[list["ProductVariant"]] = relationship(
        "ProductVariant",
        back_populates="product",
        cascade="all, delete-orphan",
        order_by="ProductVariant.sort_order",
    )

    @property
    def effective_stock(self) -> int:
        if self.quota_remaining is not None:
            return self.quota_remaining
        active = [v for v in self.variants if v.is_active]
        if active:
            return sum(v.stock for v in active)
        return self.stock