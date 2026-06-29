"""
backend/app/routes/order_tracking.py
IntaraSales.ai — NEW FILE

Branded order/appointment tracking URLs with short-lived signed tokens.

Endpoints:
  POST /tracking/generate/{order_id}
      → Business owner generates a tracking link for a customer.
      → Returns { tracking_url, expires_at }
      → URL: https://sales.intaraai.com/order/{order_id}/track?token=<jwt>

  GET  /tracking/{order_id}
      → Public endpoint — NO auth required.
      → Validates the JWT token, returns order status JSON.
      → Frontend renders a branded status page.

Token design:
  - Signed with the app SECRET_KEY + HS256
  - Claims: sub=order_id, iat, exp (24h), typ="order_track"
  - Token is single-use safe (short TTL, no state stored server-side)
  - Customers cannot manipulate order_id because the token is signed

Integration:
  The business owner can trigger link generation from the dashboard
  (orders list page) and the link is WhatsApp-shared to the customer.
  The customer opens https://sales.intaraai.com/order/{id}/track?token=...
  which calls this GET endpoint and renders the status.
"""
import uuid
import logging
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from jose import jwt, JWTError
from pydantic import BaseModel
from typing import Optional

from app.database import get_db
from app.models.order import Order, OrderStatus
from app.models.appointment import Appointment, AppointmentStatus
from app.models.business import Business
from app.dependencies import get_current_business
from app.config import settings

router = APIRouter(prefix="/tracking", tags=["OrderTracking"])
logger = logging.getLogger(__name__)

TRACKING_TOKEN_TTL_HOURS = 24
FRONTEND_URL = getattr(settings, "FRONTEND_URL", "https://sales.intaraai.com").rstrip("/")

# ── Schemas ────────────────────────────────────────────────────────────────────

class TrackingLinkResponse(BaseModel):
    tracking_url: str
    expires_at:   str   # ISO-8601
    order_id:     str


class OrderTrackingResponse(BaseModel):
    order_id:     str
    order_number: str
    status:       str
    status_label: str
    total_amount: float
    items:        list[dict]
    created_at:   str
    updated_at:   str
    business_name: str
    customer_name: Optional[str] = None
    # Appointment fields (when entity is an appointment)
    is_appointment:   bool = False
    scheduled_at:     Optional[str] = None
    service_name:     Optional[str] = None


# ── Status label map (Indonesian) ─────────────────────────────────────────────

_ORDER_STATUS_LABELS = {
    OrderStatus.PENDING_PAYMENT: "Menunggu Pembayaran",
    OrderStatus.DP_PAID:         "DP Diterima — Menunggu Pelunasan",
    OrderStatus.PAID:            "Pembayaran Dikonfirmasi ✅",
    OrderStatus.PROCESSING:      "Sedang Diproses 🔧",
    OrderStatus.SHIPPED:         "Dalam Pengiriman 🚗",
    OrderStatus.DELIVERED:       "Pesanan Diterima 📦",
    OrderStatus.CANCELLED:       "Dibatalkan ❌",
}

_APPT_STATUS_LABELS = {
    AppointmentStatus.PENDING:   "Menunggu Konfirmasi",
    AppointmentStatus.CONFIRMED: "Dikonfirmasi ✅",
    AppointmentStatus.DONE:      "Selesai 🎉",
    AppointmentStatus.CANCELLED: "Dibatalkan ❌",
}


# ── Token helpers ──────────────────────────────────────────────────────────────

def _create_tracking_token(order_id: str, entity_type: str = "order") -> tuple[str, datetime]:
    """Returns (token, expires_at)."""
    expires_at = datetime.now(timezone.utc) + timedelta(hours=TRACKING_TOKEN_TTL_HOURS)
    payload = {
        "sub":         order_id,
        "typ":         f"{entity_type}_track",
        "exp":         expires_at,
        "iat":         datetime.now(timezone.utc),
    }
    token = jwt.encode(payload, settings.SECRET_KEY, algorithm="HS256")
    return token, expires_at


def _verify_tracking_token(token: str, expected_order_id: str, entity_type: str = "order") -> bool:
    """Returns True if token is valid for the given order_id."""
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=["HS256"])
        if payload.get("sub") != expected_order_id:
            return False
        if payload.get("typ") != f"{entity_type}_track":
            return False
        return True
    except JWTError:
        return False


# ── Endpoints ──────────────────────────────────────────────────────────────────

@router.post("/generate/{order_id}", response_model=TrackingLinkResponse)
async def generate_tracking_link(
    order_id: uuid.UUID,
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    """
    Generate a signed tracking URL for a specific order.
    Only the authenticated business owner can call this.
    """
    result = await db.execute(
        select(Order).where(
            Order.id == order_id,
            Order.business_id == business.id,
        )
    )
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    token, expires_at = _create_tracking_token(str(order_id), "order")
    tracking_url = f"{FRONTEND_URL}/order/{order_id}/track?token={token}"

    logger.info(
        f"[TRACKING] Link generated for order {order.order_number} "
        f"by business {business.name}"
    )

    return TrackingLinkResponse(
        tracking_url=tracking_url,
        expires_at=expires_at.isoformat(),
        order_id=str(order_id),
    )


@router.post("/generate/appointment/{appt_id}", response_model=TrackingLinkResponse)
async def generate_appointment_tracking_link(
    appt_id: uuid.UUID,
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    """Generate a signed tracking URL for a specific appointment."""
    result = await db.execute(
        select(Appointment).where(
            Appointment.id == appt_id,
            Appointment.business_id == business.id,
        )
    )
    appt = result.scalar_one_or_none()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found")

    token, expires_at = _create_tracking_token(str(appt_id), "appointment")
    tracking_url = f"{FRONTEND_URL}/order/{appt_id}/track?token={token}&type=appointment"

    return TrackingLinkResponse(
        tracking_url=tracking_url,
        expires_at=expires_at.isoformat(),
        order_id=str(appt_id),
    )


@router.get("/{order_id}", response_model=OrderTrackingResponse)
async def get_order_tracking(
    order_id: uuid.UUID,
    token: str = Query(..., description="Signed JWT tracking token"),
    type: str = Query("order", description="'order' or 'appointment'"),
    db: AsyncSession = Depends(get_db),
):
    """
    Public endpoint — no authentication required.
    Customer opens this URL to check their order/appointment status.
    Token must be valid and match the order_id.
    """
    entity_type = "appointment" if type == "appointment" else "order"

    if not _verify_tracking_token(token, str(order_id), entity_type):
        raise HTTPException(
            status_code=401,
            detail="Link tidak valid atau sudah kadaluarsa. "
                   "Hubungi bisnis untuk mendapatkan link baru.",
        )

    # ── Order tracking ─────────────────────────────────────────────────────
    if entity_type == "order":
        result = await db.execute(
            select(Order)
            .where(Order.id == order_id)
            .options(selectinload(Order.items))
        )
        order = result.scalar_one_or_none()
        if not order:
            raise HTTPException(status_code=404, detail="Pesanan tidak ditemukan")

        # Load business name
        biz_r = await db.execute(
            select(Business).where(Business.id == order.business_id)
        )
        biz = biz_r.scalar_one_or_none()
        biz_name = biz.name if biz else "Toko"

        status_val = order.status if isinstance(order.status, str) else order.status.value
        status_label = _ORDER_STATUS_LABELS.get(order.status, status_val)

        return OrderTrackingResponse(
            order_id=str(order.id),
            order_number=order.order_number,
            status=status_val,
            status_label=status_label,
            total_amount=float(order.total_amount),
            items=[
                {
                    "name":       item.product_name,
                    "quantity":   item.quantity,
                    "unit_price": float(item.unit_price),
                    "subtotal":   float(item.subtotal),
                    "color":      item.color,
                    "size":       item.size,
                }
                for item in order.items
            ],
            created_at=order.created_at.isoformat(),
            updated_at=order.updated_at.isoformat(),
            business_name=biz_name,
            customer_name=order.customer_name,
            is_appointment=False,
        )

    # ── Appointment tracking ───────────────────────────────────────────────
    result = await db.execute(
        select(Appointment).where(Appointment.id == order_id)
    )
    appt = result.scalar_one_or_none()
    if not appt:
        raise HTTPException(status_code=404, detail="Janji temu tidak ditemukan")

    biz_r = await db.execute(
        select(Business).where(Business.id == appt.business_id)
    )
    biz = biz_r.scalar_one_or_none()
    biz_name = biz.name if biz else "Bisnis"

    status_label = _APPT_STATUS_LABELS.get(appt.status, appt.status.value)

    return OrderTrackingResponse(
        order_id=str(appt.id),
        order_number=str(appt.id)[:8].upper(),
        status=appt.status.value,
        status_label=status_label,
        total_amount=float(appt.payment_amount or 0),
        items=[],
        created_at=appt.created_at.isoformat(),
        updated_at=appt.updated_at.isoformat(),
        business_name=biz_name,
        customer_name=appt.customer_name,
        is_appointment=True,
        scheduled_at=appt.scheduled_at.isoformat() if appt.scheduled_at else None,
        service_name=appt.service_name,
    )


# ── Convenience: WhatsApp message with tracking link ──────────────────────────

def build_tracking_whatsapp_message(
    order_number: str,
    tracking_url: str,
    business_name: str,
    customer_name: str | None = None,
) -> str:
    """Returns a ready-to-send WhatsApp message with the tracking link."""
    name_part = f"Halo {customer_name}! " if customer_name else "Halo! "
    return (
        f"{name_part}✅ Terima kasih telah berbelanja di {business_name}.\n\n"
        f"Lacak pesanan #{order_number} Anda di sini:\n"
        f"{tracking_url}\n\n"
        f"Link berlaku 24 jam. Hubungi kami jika ada pertanyaan. 🙏"
    )


def should_send_tracking_whatsapp(business: Business) -> bool:
    """
    Returns True only when the business has an active WhatsApp connection.
    Call this before every send to build_tracking_whatsapp_message so that
    unconnected businesses silently skip the WhatsApp dispatch.

    Usage (in any route/service that sends a tracking link via WhatsApp):

        if should_send_tracking_whatsapp(business):
            msg = build_tracking_whatsapp_message(...)
            await send_whatsapp_text(business.evolution_instance_id, jid, msg)
        else:
            logger.info(
                f"[TRACKING] Skipping WhatsApp send for '{business.name}' "
                "— whatsapp_connected=False"
            )
    """
    return bool(business.whatsapp_connected)