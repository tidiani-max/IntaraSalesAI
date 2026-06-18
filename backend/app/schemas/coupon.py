"""
app/schemas/coupon.py
Pydantic schemas for coupon endpoints.
"""
from pydantic import BaseModel
from datetime import datetime
from typing import Optional
from enum import Enum
from uuid import UUID


class CouponTypeEnum(str, Enum):
    loyalty = "loyalty"
    referral = "referral"


class DiscountTypeEnum(str, Enum):
    amount = "amount"
    percentage = "percentage"


class CouponCreate(BaseModel):
    code: str
    coupon_type: CouponTypeEnum
    discount_type: DiscountTypeEnum
    discount_value: float
    minimum_purchase: Optional[float] = None
    expiry_date: Optional[datetime] = None
    max_uses: Optional[int] = None
    is_active: bool = True
    referral_threshold: Optional[int] = None


class CouponUpdate(BaseModel):
    code: Optional[str] = None
    coupon_type: Optional[CouponTypeEnum] = None
    discount_type: Optional[DiscountTypeEnum] = None
    discount_value: Optional[float] = None
    minimum_purchase: Optional[float] = None
    expiry_date: Optional[datetime] = None
    max_uses: Optional[int] = None
    is_active: Optional[bool] = None
    referral_threshold: Optional[int] = None


class CouponResponse(BaseModel):
    id: UUID
    business_id: UUID
    code: str
    coupon_type: CouponTypeEnum
    discount_type: DiscountTypeEnum
    discount_value: float
    minimum_purchase: Optional[float] = None
    expiry_date: Optional[datetime] = None
    max_uses: Optional[int] = None
    times_used: int
    is_active: bool
    referral_threshold: Optional[int] = None
    created_at: datetime

    class Config:
        from_attributes = True


class CouponRedemptionResponse(BaseModel):
    id: UUID
    coupon_id: UUID
    customer_id: UUID
    order_id: Optional[UUID] = None
    redeemed_at: datetime

    class Config:
        from_attributes = True


class LoyalCustomerResponse(BaseModel):
    id: UUID
    name: Optional[str] = None
    phone: str
    order_count: int