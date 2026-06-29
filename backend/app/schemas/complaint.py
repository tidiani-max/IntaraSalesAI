"""
app/schemas/complaint.py
Pydantic schemas for complaint API
"""
from pydantic import BaseModel
from datetime import datetime
from typing import Optional
from uuid import UUID

from app.models.complaint import ComplaintType, ComplaintStatus, ComplaintPriority


class ComplaintCreate(BaseModel):
    complaint_type: ComplaintType
    subject: str
    description: str
    priority: Optional[ComplaintPriority] = ComplaintPriority.MEDIUM
    
    # Optional context linking
    order_id: Optional[UUID] = None
    appointment_id: Optional[UUID] = None
    conversation_id: Optional[UUID] = None
    
    # Optional customer overrides
    customer_email: Optional[str] = None


class ComplaintUpdate(BaseModel):
    status: Optional[ComplaintStatus] = None
    resolution_notes: Optional[str] = None
    priority: Optional[ComplaintPriority] = None


class ComplaintAcknowledge(BaseModel):
    acknowledgement_message: Optional[str] = None


class ComplaintResolve(BaseModel):
    resolution_notes: str
    notify_customer: bool = True


class ComplaintEscalate(BaseModel):
    reason: Optional[str] = None


class ComplaintResponse(BaseModel):
    id: UUID
    business_id: UUID
    customer_id: UUID
    conversation_id: Optional[UUID]
    order_id: Optional[UUID]
    appointment_id: Optional[UUID]
    
    complaint_type: ComplaintType
    subject: str
    description: str
    status: ComplaintStatus
    priority: ComplaintPriority
    
    customer_name: Optional[str]
    customer_phone: Optional[str]
    customer_email: Optional[str]
    
    resolution_notes: Optional[str]
    escalated_to_owner: bool
    escalated_at: Optional[datetime]
    
    created_at: datetime
    updated_at: datetime
    resolved_at: Optional[datetime]

    class Config:
        from_attributes = True


class ComplaintListResponse(BaseModel):
    id: UUID
    subject: str
    complaint_type: ComplaintType
    status: ComplaintStatus
    priority: ComplaintPriority
    customer_name: Optional[str]
    created_at: datetime
    days_open: int = 0

    class Config:
        from_attributes = True