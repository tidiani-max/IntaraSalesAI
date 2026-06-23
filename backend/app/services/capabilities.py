"""
app/services/capabilities.py

SINGLE SOURCE OF TRUTH for what each BusinessType can do:
  - whether it has a catalog (products/services/packages)
  - whether it takes orders (cart/qty/delivery-address flow)
  - whether it takes bookings (appointment-style: date/time + name/phone)
  - whether payment-in-chat is always on, always off, or business-configurable
    for each of those flows independently (a type can have BOTH an order
    flow and a booking flow with DIFFERENT payment policies — e.g. FnB).

message_processor.py and ai_service.py both read from this module instead
of maintaining their own hardcoded BusinessType sets. This replaces the
old COMMERCE_TYPES / SERVICE_CATALOGUE_TYPES / TRAVEL_TYPES / INFO_TYPES
buckets that were duplicated (and drifting) across both files.

NOTE: TRAVEL_PACKAGES still gets its own dedicated funnel logic in
message_processor.py (collected_data state machine, document collection,
etc.) — that's travel-specific conversational flow, not a generic
capability, so it's NOT modeled here and stays as an explicit constant
in message_processor.py.
"""
from dataclasses import dataclass
from enum import Enum
from typing import Optional

from app.models.business import Business, BusinessType


class PaymentInChatPolicy(str, Enum):
    ALWAYS_ON = "always_on"
    ALWAYS_OFF = "always_off"
    BUSINESS_CHOICE = "business_choice"


@dataclass(frozen=True)
class CapabilityDefaults:
    has_catalog: bool
    has_order: bool          # cart/qty/delivery-address flow
    has_booking: bool        # appointment-style flow (date/time + name/phone)
    booking_label: str        # human label passed to _appointment_booking_block, e.g. "janji temu"

    order_payment_policy: Optional[PaymentInChatPolicy]    # None if has_order is False
    order_payment_default: bool                            # used only if policy == BUSINESS_CHOICE

    booking_payment_policy: Optional[PaymentInChatPolicy]  # None if has_booking is False
    booking_payment_default: bool                          # used only if policy == BUSINESS_CHOICE


# ── THE MATRIX ──────────────────────────────────────────────────────────────
CAPABILITY_MATRIX: dict[BusinessType, CapabilityDefaults] = {

    BusinessType.PRODUCTS_SELLER: CapabilityDefaults(
        has_catalog=True, has_order=True, has_booking=False,
        booking_label="",
        order_payment_policy=PaymentInChatPolicy.ALWAYS_ON, order_payment_default=True,
        booking_payment_policy=None, booking_payment_default=False,
    ),

    # FnB is the only type with BOTH an order flow AND a booking flow,
    # each with its own independent (fixed) payment policy.
    BusinessType.FNB: CapabilityDefaults(
        has_catalog=True, has_order=True, has_booking=True,
        booking_label="reservasi meja",
        order_payment_policy=PaymentInChatPolicy.ALWAYS_ON, order_payment_default=True,
        booking_payment_policy=PaymentInChatPolicy.ALWAYS_OFF, booking_payment_default=False,
    ),

   BusinessType.SERVICE_INFORMATION: CapabilityDefaults(
    has_catalog=True, has_order=True, has_booking=True,
    booking_label="janji temu",
    order_payment_policy=PaymentInChatPolicy.ALWAYS_ON, order_payment_default=True,
    booking_payment_policy=PaymentInChatPolicy.BUSINESS_CHOICE, booking_payment_default=False,
),

    BusinessType.TRANSPORT: CapabilityDefaults(
        has_catalog=True, has_order=False, has_booking=True,
        booking_label="reservasi tempat duduk",
        order_payment_policy=None, order_payment_default=False,
        booking_payment_policy=PaymentInChatPolicy.BUSINESS_CHOICE, booking_payment_default=True,
    ),

    BusinessType.HEALTH: CapabilityDefaults(
        has_catalog=True, has_order=False, has_booking=True,
        booking_label="janji temu",
        order_payment_policy=None, order_payment_default=False,
        booking_payment_policy=PaymentInChatPolicy.BUSINESS_CHOICE, booking_payment_default=False,
    ),

    BusinessType.EDUCATION: CapabilityDefaults(
        has_catalog=True, has_order=False, has_booking=True,
        booking_label="pendaftaran",
        order_payment_policy=None, order_payment_default=False,
        booking_payment_policy=PaymentInChatPolicy.BUSINESS_CHOICE, booking_payment_default=False,
    ),

    BusinessType.REAL_ESTATE: CapabilityDefaults(
        has_catalog=True, has_order=False, has_booking=True,
        booking_label="kunjungan",
        order_payment_policy=None, order_payment_default=False,
        booking_payment_policy=PaymentInChatPolicy.ALWAYS_OFF, booking_payment_default=False,
    ),

    BusinessType.EVENTS: CapabilityDefaults(
        has_catalog=True, has_order=False, has_booking=True,
        booking_label="penawaran / reservasi",
        order_payment_policy=None, order_payment_default=False,
        booking_payment_policy=PaymentInChatPolicy.ALWAYS_ON, booking_payment_default=True,
    ),

    BusinessType.TRAVEL_PACKAGES: CapabilityDefaults(
        has_catalog=True, has_order=False, has_booking=True,
        booking_label="pendaftaran",
        order_payment_policy=None, order_payment_default=False,
        booking_payment_policy=PaymentInChatPolicy.BUSINESS_CHOICE, booking_payment_default=True,
    ),

    BusinessType.CUSTOM: CapabilityDefaults(
        has_catalog=False, has_order=False, has_booking=False,
        booking_label="",
        order_payment_policy=None, order_payment_default=False,
        booking_payment_policy=None, booking_payment_default=False,
    ),
}


def get_capabilities(business_type: BusinessType) -> CapabilityDefaults:
    return CAPABILITY_MATRIX[business_type]


# ── Derived type sets (replace the old hand-maintained buckets) ─────────────
ALL_CATALOGUE_TYPES = frozenset(bt for bt, c in CAPABILITY_MATRIX.items() if c.has_catalog)
ORDER_TYPES         = frozenset(bt for bt, c in CAPABILITY_MATRIX.items() if c.has_order)
BOOKING_TYPES       = frozenset(bt for bt, c in CAPABILITY_MATRIX.items() if c.has_booking)
INFO_TYPES          = frozenset(bt for bt, c in CAPABILITY_MATRIX.items() if not c.has_catalog)


# ── Resolvers ─────────────────────────────────────────────────────────────────

def _resolve_policy(
    policy: Optional[PaymentInChatPolicy],
    default: bool,
    business: Business,
) -> bool:
    if policy == PaymentInChatPolicy.ALWAYS_ON:
        return True
    if policy == PaymentInChatPolicy.ALWAYS_OFF:
        return False
    if policy == PaymentInChatPolicy.BUSINESS_CHOICE:
        override = getattr(business, "payment_in_chat_override", None)
        return override if override is not None else default
    return False


def resolve_order_payment_in_chat(business: Business) -> bool:
    """Resolved payment-in-chat flag for the ORDER flow of this business. False if no order flow."""
    caps = get_capabilities(business.business_type)
    if not caps.has_order:
        return False
    return _resolve_policy(caps.order_payment_policy, caps.order_payment_default, business)


def resolve_booking_payment_in_chat(business: Business) -> bool:
    """Resolved payment-in-chat flag for the BOOKING flow of this business. False if no booking flow."""
    caps = get_capabilities(business.business_type)
    if not caps.has_booking:
        return False
    return _resolve_policy(caps.booking_payment_policy, caps.booking_payment_default, business)


def is_order_payment_overridable(business_type: BusinessType) -> bool:
    return get_capabilities(business_type).order_payment_policy == PaymentInChatPolicy.BUSINESS_CHOICE


def is_booking_payment_overridable(business_type: BusinessType) -> bool:
    return get_capabilities(business_type).booking_payment_policy == PaymentInChatPolicy.BUSINESS_CHOICE


def is_payment_in_chat_overridable(business_type: BusinessType) -> bool:
    """True if THIS business type exposes a payment_in_chat_override toggle at all
    (for either its order or booking flow — never both, per the matrix)."""
    return is_order_payment_overridable(business_type) or is_booking_payment_overridable(business_type)