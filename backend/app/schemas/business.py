"""
app/schemas/business.py
────────────────────────
Pydantic schemas for Business CRUD + auth responses.

CHANGES:
  - BusinessResponse now includes subscription_status, trial_ends_at,
    subscription_expires_at so the frontend can show the trial banner.
"""
from __future__ import annotations
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict
from app.models.business import BusinessType, BusinessStatus, SubscriptionStatus


# ── Create ─────────────────────────────────────────────────────────────────────
class BusinessCreate(BaseModel):
    name:          str
    phone_number:  str
    password:      str
    email:         Optional[str] = None
    business_type: BusinessType  = BusinessType.PRODUCTS_SELLER


# ── Login ──────────────────────────────────────────────────────────────────────
class BusinessLogin(BaseModel):
    phone_number: str
    password:     str


# ── Update (PATCH /auth/settings) ─────────────────────────────────────────────
class BusinessUpdate(BaseModel):
    name:                 Optional[str] = None
    email:                Optional[str] = None
    description:          Optional[str] = None
    faq:                  Optional[str] = None
    payment_instructions: Optional[str] = None
    ai_tone:              Optional[str] = None
    accept_cod:           Optional[bool] = None
    reminders_enabled:    Optional[bool] = None
    reminder_24h_enabled: Optional[bool] = None
    reminder_1h_enabled:  Optional[bool] = None
    coupons_enabled:      Optional[bool] = None 


# ── Response ───────────────────────────────────────────────────────────────────
class BusinessResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id:           str
    name:         str
    phone_number: str
    email:        Optional[str]         = None
    business_type: BusinessType
    status:       BusinessStatus

    whatsapp_connected:       bool
    whatsapp_phone_number_id: Optional[str] = None
    whatsapp_business_phone:  Optional[str] = None

    description:          Optional[str] = None
    payment_instructions: Optional[str] = None
    faq:                  Optional[str] = None
    ai_tone:              Optional[str] = None
    accept_cod:           bool          = False

    reminders_enabled:    bool = True
    reminder_24h_enabled: bool = True
    reminder_1h_enabled:  bool = True
    reminder_1h_enabled:  bool = True
    coupons_enabled:      bool = False
    
    # ── Subscription ──────────────────────────────────────────────────────
    subscription_status:     SubscriptionStatus = SubscriptionStatus.TRIAL
    trial_ends_at:           Optional[datetime]  = None
    subscription_expires_at: Optional[datetime]  = None

    is_active:  bool
    created_at: datetime

    # UUID → str
    @classmethod
    def model_validate(cls, obj, *args, **kwargs):
        if hasattr(obj, "__dict__"):
            obj_dict = {c.name: getattr(obj, c.name) for c in obj.__table__.columns}
            obj_dict["id"] = str(obj_dict["id"])
            return cls(**obj_dict)
        return super().model_validate(obj, *args, **kwargs)


# ── Token ──────────────────────────────────────────────────────────────────────
class TokenResponse(BaseModel):
    access_token: str
    token_type:   str            = "bearer"
    business:     BusinessResponse