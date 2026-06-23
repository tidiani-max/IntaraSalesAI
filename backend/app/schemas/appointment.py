"""
backend/app/schemas/appointment.py
Intarasale.ai — v2

Changes:
  - Added AppointmentCreate schema for manual walk-in bookings from dashboard
  - Added appointment_type to AppointmentResponse
  - Added staff_notes to AppointmentResponse and AppointmentUpdate
  - AppointmentCreate supports creating both walk_in and whatsapp types
"""
from pydantic import BaseModel
from typing import Optional
from uuid import UUID
from datetime import datetime
from decimal import Decimal
from app.models.appointment import AppointmentStatus, PaymentStatus, AppointmentType


class AppointmentResponse(BaseModel):
    id:               UUID
    business_id:      UUID
    service_name:     str
    scheduled_at:     Optional[datetime] = None
    duration_minutes: Optional[int]      = None
    status:           AppointmentStatus
    appointment_type: AppointmentType    = AppointmentType.WHATSAPP

    # Payment
    payment_amount:         Optional[Decimal]  = None
    payment_method:         Optional[str]      = None
    payment_status:         PaymentStatus      = PaymentStatus.PENDING
    payment_screenshot_url: Optional[str]      = None
    payment_confirmed_at:   Optional[datetime] = None

    # Legacy
    price: Optional[str] = None

    customer_name:  Optional[str] = None
    customer_phone: Optional[str] = None
    notes:          Optional[str] = None
    staff_notes:    Optional[str] = None
    created_at:     datetime
    updated_at:     datetime

    class Config:
        from_attributes = True


class AppointmentCreate(BaseModel):
    """
    Used by dashboard staff to manually create a walk-in (or whatsapp) appointment.
    customer_phone is required so the system can match/create a Customer record.
    """
    service_name:     str
    customer_name:    str
    customer_phone:   str                          # e.g. "081234567890"
    scheduled_at:     Optional[datetime]  = None
    duration_minutes: Optional[int]       = None
    payment_amount:   Optional[Decimal]   = None
    payment_method:   Optional[str]       = None   # "transfer" | "cod" | etc.
    notes:            Optional[str]       = None
    staff_notes:      Optional[str]       = None
    appointment_type: AppointmentType     = AppointmentType.WALK_IN


class AppointmentUpdate(BaseModel):
    service_name:     Optional[str]       = None
    scheduled_at:     Optional[datetime]  = None
    duration_minutes: Optional[int]       = None
    price:            Optional[str]       = None
    notes:            Optional[str]       = None
    staff_notes:      Optional[str]       = None
    payment_amount:   Optional[Decimal]   = None
    payment_method:   Optional[str]       = None
    appointment_type: Optional[AppointmentType] = None


class AppointmentCancel(BaseModel):
    reason: Optional[str] = None


class AppointmentConfirmPayment(BaseModel):
    notes: Optional[str] = None