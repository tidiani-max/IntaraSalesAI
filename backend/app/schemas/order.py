"""
app/schemas/order.py
Intarasale.ai — v2
Changes:
  - Added DP fields to OrderResponse
  - Added OrderStatus.DP_PAID
  - Fixed customer_language default to "indonesian"
  - Added DocumentResponse reference
"""
from pydantic import BaseModel
from typing import Optional, List
from uuid import UUID
from decimal import Decimal
from datetime import datetime
from app.models.order import OrderStatus


class OrderItemResponse(BaseModel):
    id:           UUID
    product_name: str
    unit_price:   Decimal
    quantity:     int
    subtotal:     Decimal
    color:        Optional[str] = None
    size:         Optional[str] = None

    class Config:
        from_attributes = True


class PromotionSnippet(BaseModel):
    id:              UUID
    title:           str
    discount_amount: Optional[float]   = None
    expires_at:      Optional[datetime] = None

    class Config:
        from_attributes = True


class OrderResponse(BaseModel):
    id:           UUID
    order_number: str
    status:       OrderStatus
    total_amount: Decimal

    # Down payment
    dp_amount:           Optional[Decimal]  = None
    dp_paid_at:          Optional[datetime] = None
    dp_screenshot_url:   Optional[str]      = None
    remaining_balance:   Optional[Decimal]  = None
    full_payment_due_at: Optional[datetime] = None

    # Full payment
    payment_screenshot_url: Optional[str]      = None
    payment_verified_at:    Optional[datetime] = None

    # Tracking
    tracking_company: Optional[str]      = None   # ← ADD
    tracking_number:  Optional[str]      = None   # ← ADD
    tracking_sent_at: Optional[datetime] = None   # ← ADD

    created_at: datetime
    items:      List[OrderItemResponse]

    # Customer details
    customer_name:     Optional[str]     = None
    customer_phone:    Optional[str]     = None
    delivery_address:  Optional[str]     = None
    customer_language: Optional[str]     = "indonesian"
    notes:             Optional[str]     = None  

    # Promotion
    promotion_id:       Optional[UUID]            = None
    promotion_discount: Optional[Decimal]         = None
    promotion:          Optional[PromotionSnippet] = None

    class Config:
        from_attributes = True


class OrderStatusUpdate(BaseModel):
    status: OrderStatus


class OrderDPUpdate(BaseModel):
    """Used by dashboard agent to confirm DP receipt."""
    dp_paid_at:        datetime
    dp_screenshot_url: Optional[str]  = None
    payment_reference: Optional[str]  = None