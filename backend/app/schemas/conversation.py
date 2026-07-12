"""
app/schemas/conversation.py
Intarasale.ai — v2
Changes:
  - ConversationResponse now includes collected_data and documents list
  - New DocumentResponse schema for CustomerDocument
  - ConversationStateUpdate schema for dashboard agent controls
"""
from pydantic import BaseModel
from typing import Optional, List
from uuid import UUID
from datetime import datetime
from app.models.conversation import ConversationState
from app.models.message import MessageDirection, MessageType
from app.models.customer_document import DocumentType


class MessageResponse(BaseModel):
    id:                   UUID
    direction:            MessageDirection
    message_type:         MessageType
    content:              Optional[str]
    media_url:            Optional[str]
    is_payment_screenshot: bool
    created_at:           datetime

    class Config:
        from_attributes = True


class DocumentResponse(BaseModel):
    id:                UUID
    document_type:     DocumentType
    file_url:          str
    is_verified:       bool
    verified_by:       Optional[str]  = None
    verified_at:       Optional[datetime] = None
    reject_reason:     Optional[str]  = None
    notes:             Optional[str]  = None
    created_at:        datetime

    class Config:
        from_attributes = True



class ComplaintSummary(BaseModel):
    id:                UUID
    complaint_type:    str          # was: category: str
    description:       str
    status:            str
    image_url:         Optional[str] = None
    resolution_notes:  Optional[str] = None
    resolved_by:       Optional[str] = None
    created_at:        datetime

    class Config:
        from_attributes = True



class ConversationResponse(BaseModel):
    id:               UUID
    customer_id:      UUID
    customer_phone:   Optional[str] = None
    customer_name:    Optional[str] = None
    state:            ConversationState
    ai_enabled:       bool
    last_message_at:  datetime

    # Travel funnel: partial form data persisted across sessions
    collected_data:   Optional[str] = None   # raw JSON string

    messages:         Optional[List[MessageResponse]]  = None
    documents:        Optional[List[DocumentResponse]] = None
    complaints:        Optional[List[ComplaintSummary]] = None

    class Config:
        from_attributes = True


class ConversationStateUpdate(BaseModel):
    """Used by dashboard agents to manually override conversation state."""
    state:      Optional[ConversationState] = None
    ai_enabled: Optional[bool]              = None