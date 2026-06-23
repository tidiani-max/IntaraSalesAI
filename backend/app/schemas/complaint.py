"""
app/schemas/complaint.py
Pydantic schemas for the Complaint feature.
"""
from __future__ import annotations
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict
import uuid

from app.models.complaint import ComplaintCategory, ComplaintStatus


class ComplaintResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id:              uuid.UUID
    business_id:     uuid.UUID
    customer_id:     uuid.UUID
    conversation_id: Optional[uuid.UUID] = None
    order_id:        Optional[uuid.UUID] = None

    category:    ComplaintCategory
    description: str
    image_url:   Optional[str] = None

    status:           ComplaintStatus
    resolution_notes: Optional[str] = None
    resolved_by:      Optional[str] = None
    resolved_at:      Optional[datetime] = None

    created_at: datetime
    updated_at: datetime

    # Injected by the route (not real model columns) — lets the dashboard
    # show "who complained" without a second lookup, same pattern as
    # ConversationResponse.customer_name/customer_phone.
    customer_name:  Optional[str] = None
    customer_phone: Optional[str] = None


class ComplaintUpdateRequest(BaseModel):
    status:           Optional[ComplaintStatus] = None
    resolution_notes: Optional[str] = None