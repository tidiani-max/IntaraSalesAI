"""
app/models/coupon.py
Coupon system for loyalty and referral promotions.
"""
import uuid
from datetime import datetime
from sqlalchemy import String, Float, Integer, Boolean, DateTime, ForeignKey, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy import Enum as SAEnum
import enum

from app.database import Base


class CouponType(str, enum.Enum):
    LOYALTY = "loyalty"
    REFERRAL = "referral"


class DiscountType(str, enum.Enum):
    AMOUNT = "amount"
    PERCENTAGE = "percentage"


class Coupon(Base):
    __tablename__ = "coupons"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    business_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("businesses.id", ondelete="CASCADE"), nullable=False
    )
    
    code: Mapped[str] = mapped_column(String(50), nullable=False)
    coupon_type: Mapped[CouponType] = mapped_column(
        SAEnum(CouponType, values_callable=lambda x: [e.value for e in x], name="coupontype"),
        nullable=False
    )
    discount_type: Mapped[DiscountType] = mapped_column(
        SAEnum(DiscountType, values_callable=lambda x: [e.value for e in x], name="discounttype"),
        nullable=False
    )
    
    discount_value: Mapped[float] = mapped_column(Float, nullable=False)
    minimum_purchase: Mapped[float] = mapped_column(Float, nullable=True)
    expiry_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=True)
    max_uses: Mapped[int] = mapped_column(Integer, nullable=True)
    times_used: Mapped[int] = mapped_column(Integer, default=0)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    referral_threshold: Mapped[int] = mapped_column(Integer, nullable=True)
    
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=datetime.utcnow, onupdate=datetime.utcnow
    )

    # Relationships
    business: Mapped["Business"] = relationship("Business", back_populates="coupons")
    redemptions: Mapped[list["CouponRedemption"]] = relationship("CouponRedemption", back_populates="coupon", cascade="all, delete-orphan")

    __table_args__ = (
        UniqueConstraint("business_id", "code", name="uq_business_coupon_code"),
    )