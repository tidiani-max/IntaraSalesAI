"""
backend/app/routes/orders.py
Handles Order management, WhatsApp confirmations, and Payment tracking.
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from typing import List
import uuid
import logging
from datetime import datetime

from app.database import get_db
from app.models.order import Order, OrderStatus
from app.models.business import Business
from app.schemas.order import OrderResponse, OrderStatusUpdate
from app.dependencies import get_current_business
from app.config import settings

router = APIRouter(prefix="/orders", tags=["Orders"])
logger = logging.getLogger(__name__)


# ── Shorthand: load order with all relations ──────────────────────────────────
def _order_options():
    return [
        selectinload(Order.items),
        selectinload(Order.promotion),   # ← always load promotion
    ]


# ── Confirmation messages ──────────────────────────────────────────────────────
def _confirm_message(order: Order, language: str = "indonesian") -> str:
    total = f"{float(order.total_amount):,.0f}".replace(",", ".")

    item_lines = []
    for item in order.items:
        parts = [f"{item.quantity}x {item.product_name}"]
        if item.color:
            parts.append(f"warna: {item.color}")
        if item.size:
            parts.append(f"ukuran: {item.size}")
        item_lines.append(" — ".join(parts))

    items_text = "\n".join(f"• {l}" for l in item_lines)

    promo_line = ""
    if order.promotion_discount:
        discount = f"{float(order.promotion_discount):,.0f}".replace(",", ".")
        promo_line = f"\n🏷️ Diskon promo: -Rp {discount}\n"

    coupon_line = ""
    if order.notes and order.notes.startswith("Kupon "):
        coupon_line = f"\n🎟️ {order.notes}\n"

    return (
        f"✅ Pesanan Anda #{order.order_number} telah dikonfirmasi!\n\n"
        f"📦 Item:\n{items_text}\n"
        f"{promo_line}"
        f"{coupon_line}"
        f"💰 Total: Rp {total}\n\n"
        f"🚗 Kurir akan segera menghubungi Anda, Insya Allah!\n"
        f"Terima kasih atas kepercayaan Anda 🙏"
    )
# ── Routes ─────────────────────────────────────────────────────────────────────

@router.get("/", response_model=List[OrderResponse])
async def list_orders(
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Order)
        .where(Order.business_id == business.id)
        .options(*_order_options())
        .order_by(Order.created_at.desc())
    )
    return result.scalars().all()


@router.get("/{order_id}", response_model=OrderResponse)
async def get_order(
    order_id: uuid.UUID,
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Order)
        .where(Order.id == order_id, Order.business_id == business.id)
        .options(*_order_options())
    )
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order


@router.patch("/{order_id}/status", response_model=OrderResponse)
async def update_order_status(
    order_id: uuid.UUID,
    data: OrderStatusUpdate,
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Order)
        .where(Order.id == order_id, Order.business_id == business.id)
        .options(*_order_options())
    )
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    order.status = data.status

    # Notify customer via WhatsApp
    try:
        from app.services.message_processor import send_order_status_message
        await send_order_status_message(order, business)
    except Exception as e:
        logger.error(f"Status notification failed: {e}")

    await db.commit()
    await db.refresh(order)
    return OrderResponse.model_validate(order)


@router.post("/{order_id}/confirm", response_model=OrderResponse)
async def confirm_order(
    order_id: uuid.UUID,
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    """Confirm order & send WhatsApp message to customer."""
    result = await db.execute(
        select(Order)
        .where(Order.id == order_id, Order.business_id == business.id)
        .options(*_order_options())
    )
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    order.status = OrderStatus.PROCESSING
    await db.flush()

    if order.customer_phone and business.evolution_instance_id:
        try:
            from app.services import whatsapp_service
            message = _confirm_message(order, order.customer_language or "french")
            await whatsapp_service.send_text_message(
                phone_number_id=business.evolution_instance_id,
                access_token=settings.EVOLUTION_API_KEY,
                to=order.customer_phone,
                text=message,
            )
        except Exception as e:
            logger.error(f"WhatsApp confirm send failed: {e}")

    await db.commit()
    await db.refresh(order)
    return OrderResponse.model_validate(order)


@router.post("/{order_id}/mark-paid", response_model=OrderResponse)
async def mark_order_as_paid(
    order_id: uuid.UUID,
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    """Mark order as PAID — independent of fulfillment status."""
    result = await db.execute(
        select(Order)
        .where(Order.id == order_id, Order.business_id == business.id)
        .options(*_order_options())
    )
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    order.status = OrderStatus.PAID
    order.payment_verified_at = datetime.utcnow()

    await db.commit()
    await db.refresh(order)
    return OrderResponse.model_validate(order)


@router.patch("/{order_id}", response_model=OrderResponse)
async def update_order(
    order_id: uuid.UUID,
    data: dict,
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    """Update order fields (e.g. tracking info) and notify customer via WhatsApp."""
    result = await db.execute(
        select(Order)
        .where(Order.id == order_id, Order.business_id == business.id)
        .options(*_order_options())
    )
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    tracking_updated = False
    for key, value in data.items():
        if hasattr(order, key):
            setattr(order, key, value)
            if key in ("tracking_company", "tracking_number"):
                tracking_updated = True

    if tracking_updated:
        # Block entirely if WhatsApp isn't connected — don't silently skip.
        if not business.whatsapp_connected:
            raise HTTPException(
                status_code=400,
                detail="WhatsApp bisnis belum terhubung. Hubungkan WhatsApp terlebih dahulu untuk mengirim info resi ke pelanggan.",
            )

        if order.tracking_company and order.tracking_number and order.customer_phone:
            from app.services import whatsapp_service
            message = (
                f"📦 Pesanan Anda #{order.order_number} sudah dikirim!\n\n"
                f"🚚 Kurir: *{order.tracking_company}*\n"
                f"📋 No. Resi: *{order.tracking_number}*\n\n"
                f"Lacak paket Anda di website resmi {order.tracking_company}.\n"
                f"Terima kasih sudah berbelanja! 🙏"
            )
            resp = await whatsapp_service.send_text_message(
                phone_number_id=business.evolution_instance_id,
                access_token=settings.EVOLUTION_API_KEY,
                to=order.customer_phone,
                text=message,
            )
            if resp is None or resp.status_code >= 400:
                detail = resp.text[:200] if resp is not None else "evolution_instance_id kosong/tidak valid"
                logger.error(f"Tracking WA notification failed: {detail}")
                raise HTTPException(
                    status_code=502,
                    detail=f"Gagal mengirim WhatsApp ke pelanggan ({detail}). Info resi tidak disimpan.",
                )
            order.tracking_sent_at = datetime.utcnow()

    await db.commit()
    await db.refresh(order)
    return OrderResponse.model_validate(order)


