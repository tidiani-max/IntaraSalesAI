"""
app/schemas/business.py
────────────────────────
Pydantic schemas for Business CRUD + auth responses.

CHANGES:
  - BusinessResponse now includes subscription_status, trial_ends_at,
    subscription_expires_at so the frontend can show the trial banner.
  - BusinessResponse now also exposes RESOLVED capability flags
    (has_catalog / has_order / has_booking / order_payment_in_chat /
    booking_payment_in_chat / payment_in_chat_overridable) derived from
    app/services/capabilities.py, so the frontend doesn't need to
    re-implement the capability matrix.
  - BusinessUpdate now accepts payment_in_chat_override (nullable bool).
    Only businesses whose type has a BUSINESS_CHOICE payment policy may
    set this — enforced in routes/auth.py's PATCH /auth/settings.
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
    coupons_enabled:      Optional[bool] = None   # ← ADD

    # Nullable on purpose: explicit None passed by the client means "use
    # type default", but since BusinessUpdate.model_dump(exclude_none=True)
    # is used in routes/auth.py, sending this field as null from the client
    # actually means "don't touch it" (same as omitting it) — to CLEAR an
    # override back to "use type default", the frontend should call this
    # with payment_in_chat_override explicitly and the route should treat
    # that as a deliberate reset. See routes/auth.py for the guard logic.
    payment_in_chat_override: Optional[bool] = None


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
    coupons_enabled:      bool = False   # ← ADD

    # ── Capability matrix (resolved) ─────────────────────────────────────
    # Derived from app/services/capabilities.py — tells the frontend what
    # this business's bot can do, without re-implementing the matrix there.
    has_catalog: bool = True
    has_order:   bool = False
    has_booking: bool = False

    # None when the corresponding flow doesn't apply to this business type.
    order_payment_in_chat:   Optional[bool] = None
    booking_payment_in_chat: Optional[bool] = None

    # Raw stored override value (null = not overridden, using type default).
    payment_in_chat_override: Optional[bool] = None
    # Whether this business type allows the override to be set at all.
    # If False, the frontend should NOT show a payment-in-chat toggle.
    payment_in_chat_overridable: bool = False

    # ── Subscription ──────────────────────────────────────────────────────
    subscription_status:     SubscriptionStatus = SubscriptionStatus.TRIAL
    trial_ends_at:           Optional[datetime]  = None
    subscription_expires_at: Optional[datetime]  = None

    is_active:  bool
    created_at: datetime

    # UUID → str, plus computed capability fields
    @classmethod
    def model_validate(cls, obj, *args, **kwargs):
        if hasattr(obj, "__dict__"):
            obj_dict = {c.name: getattr(obj, c.name) for c in obj.__table__.columns}
            obj_dict["id"] = str(obj_dict["id"])

            from app.services.capabilities import (
                get_capabilities,
                resolve_order_payment_in_chat,
                resolve_booking_payment_in_chat,
                is_payment_in_chat_overridable,
            )

            caps = get_capabilities(obj.business_type)
            obj_dict["has_catalog"] = caps.has_catalog
            obj_dict["has_order"]   = caps.has_order
            obj_dict["has_booking"] = caps.has_booking
            obj_dict["order_payment_in_chat"]   = (
                resolve_order_payment_in_chat(obj) if caps.has_order else None
            )
            obj_dict["booking_payment_in_chat"] = (
                resolve_booking_payment_in_chat(obj) if caps.has_booking else None
            )
            obj_dict["payment_in_chat_overridable"] = is_payment_in_chat_overridable(obj.business_type)

            return cls(**obj_dict)
        return super().model_validate(obj, *args, **kwargs)


# ── Token ──────────────────────────────────────────────────────────────────────
class TokenResponse(BaseModel):
    access_token: str
    token_type:   str            = "bearer"
    business:     BusinessResponse