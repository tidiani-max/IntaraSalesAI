"""
backend/app/schemas/table_booking.py
Intara Sales AI — v2

Pydantic schemas for table booking API requests and responses.
"""
from pydantic import BaseModel
from datetime import datetime, date
from typing import Optional
import uuid


class TableBookingCreate(BaseModel):
    """Create a new table booking"""
    customer_name: str
    customer_phone: str
    party_size: int
    reservation_date: str  # "YYYY-MM-DD"
    reservation_time: str  # "HH:mm"
    notes: Optional[str] = None
    staff_notes: Optional[str] = None


class TableBookingUpdate(BaseModel):
    """Update a table booking (partial)"""
    customer_name: Optional[str] = None
    customer_phone: Optional[str] = None
    party_size: Optional[int] = None
    reservation_date: Optional[str] = None
    reservation_time: Optional[str] = None
    status: Optional[str] = None
    notes: Optional[str] = None
    staff_notes: Optional[str] = None


class TableBookingCancel(BaseModel):
    """Cancel a table booking with optional reason"""
    reason: Optional[str] = None


class TableBookingResponse(BaseModel):
    """Table booking response (read)"""
    id: uuid.UUID
    business_id: uuid.UUID
    customer_id: Optional[uuid.UUID]
    conversation_id: Optional[uuid.UUID]
    customer_name: str
    customer_phone: str
    party_size: int
    reservation_date: date
    reservation_time: str
    status: str
    notes: Optional[str]
    staff_notes: Optional[str]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True