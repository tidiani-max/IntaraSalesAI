"""
app/schemas/coupon.py
Pydantic schemas for coupon API endpoints.
"""
from datetime import datetime
from typing import Optional
from pydantic import BaseModel
from uuid import UUID


class CouponCreate(BaseModel):
    code: str
    coupon_type: str  # "loyalty" | "referral"
    discount_type: str  # "amount" | "percentage"
    discount_value: float
    minimum_purchase: Optional[float] = None
    expiry_date: Optional[datetime] = None
    max_uses: Optional[int] = None
    referral_threshold: Optional[int] = None


class CouponUpdate(BaseModel):
    code: Optional[str] = None
    coupon_type: Optional[str] = None
    discount_type: Optional[str] = None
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
    coupon_type: str
    discount_type: str
    discount_value: float
    minimum_purchase: Optional[float]
    expiry_date: Optional[datetime]
    max_uses: Optional[int]
    times_used: int
    is_active: bool
    referral_threshold: Optional[int]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class CouponRedemptionResponse(BaseModel):
    id: UUID
    coupon_id: UUID
    customer_id: UUID
    order_id: Optional[UUID]
    redeemed_at: datetime

    class Config:
        from_attributes = True


class LoyalCustomerResponse(BaseModel):
    id: UUID
    name: str
    phone: str
    order_count: int