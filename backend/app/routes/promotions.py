"""
app/routes/promotions.py
─────────────────────────
WhatsApp broadcast promotions — create, send, delete.

v3 changes:
  - Video promotion support: if video_url is set, sends as video instead of image.
  - image_url on promotion overrides product image.
  - All user-facing messages are in Indonesian.
  - Robust send pipeline: primary → direct fallback for both image and video.
"""
import uuid
import json
import asyncio
import random
import logging
import httpx
from datetime import datetime, timezone
from decimal import Decimal
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.database import get_db, AsyncSessionLocal
from app.dependencies import get_current_business
from app.models.business import Business
from app.models.promotion import Promotion, PromotionStatus
from app.models.customer import Customer
from app.models.product import Product
from app.schemas.promotion import PromotionCreate, PromotionOut
from app.services import whatsapp_service
from app.config import settings

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/promotions", tags=["Promotions"])


# ── Message builder ────────────────────────────────────────────────────────────

def _build_promo_message(promo: Promotion, product) -> str:
    lines = [promo.message]

    if product:
        lines.append(f"\n🛍️ *{product.name}*")
        original_price = float(product.price)
        if promo.discount_amount:
            discounted = max(original_price - float(promo.discount_amount), 0)
            lines.append(f"~~Rp {original_price:,.0f}~~ → *Rp {discounted:,.0f}*")
            lines.append(f"💸 Hemat Rp {float(promo.discount_amount):,.0f}!")
        else:
            lines.append(f"Harga: *Rp {original_price:,.0f}*")

    lines.append("")
    if promo.scheduled_at:
        lines.append(f"📅 *Mulai:* {promo.scheduled_at.strftime('%d/%m/%Y %H:%M')}")
    if promo.expires_at:
        lines.append(f"⏰ *Berlaku hingga:* {promo.expires_at.strftime('%d/%m/%Y %H:%M')}")
    else:
        lines.append("⏰ *Penawaran terbatas!*")

    lines.append("\n_Balas pesan ini untuk memesan dengan penawaran ini_ 🛒")
    return "\n".join(lines)


# ── Direct media fallback ──────────────────────────────────────────────────────

async def _send_media_direct(
    instance_name: str,
    to: str,
    media_url: str,
    mediatype: str,   # "image" or "video"
    caption: str = "",
    mimetype: str = "",
) -> bool:
    url = f"{settings.EVOLUTION_API_URL}/message/sendMedia/{instance_name}"
    if not mimetype:
        mimetype = "image/jpeg" if mediatype == "image" else "video/mp4"
    payload = {
        "number":    to,
        "mediatype": mediatype,
        "mimetype":  mimetype,
        "media":     media_url,
        "caption":   caption,
    }
    try:
        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.post(
                url, json=payload,
                headers={"apikey": settings.EVOLUTION_API_KEY, "Content-Type": "application/json"},
            )
            return resp.status_code < 400
    except Exception as e:
        logger.error(f"Direct {mediatype} send failed for {to}: {e}")
        return False


async def _send_video_message(instance_name: str, to: str, video_url: str, caption: str = "") -> bool:
    """Send a video message via Evolution API."""
    url = f"{settings.EVOLUTION_API_URL}/message/sendMedia/{instance_name}"
    payload = {
        "number":    to,
        "mediatype": "video",
        "mimetype":  "video/mp4",
        "media":     video_url,
        "caption":   caption,
    }
    try:
        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.post(
                url, json=payload,
                headers={"apikey": settings.EVOLUTION_API_KEY, "Content-Type": "application/json"},
            )
            if resp.status_code >= 400:
                logger.error(f"sendVideo {resp.status_code}: {resp.text[:200]} → {to}")
                return False
            logger.info(f"Video delivered to {to} ({resp.status_code})")
            return True
    except Exception as e:
        logger.error(f"sendVideo failed for {to}: {e}")
        return False


# ── Resolve effective media for a promotion ────────────────────────────────────

def _get_promotion_media(promo: Promotion, product) -> tuple[str | None, str]:
    """
    Returns (media_url, media_type) where media_type is 'video', 'image', or 'none'.
    Priority: promo.video_url > promo.image_url > product.image_url
    """
    # Video always takes highest priority
    if promo.video_url and not promo.video_url.startswith("http://localhost"):
        return promo.video_url, "video"

    # Explicit image override on promotion
    if promo.image_url and not promo.image_url.startswith("http://localhost"):
        return promo.image_url, "image"

    # Fall back to product image
    if product and product.image_url and not product.image_url.startswith("http://localhost"):
        return product.image_url, "image"

    return None, "none"


# ── Background broadcast ───────────────────────────────────────────────────────

async def _broadcast(
    promotion_id: uuid.UUID,
    business_id: uuid.UUID,
    instance_id: str,
) -> None:
    """
    Background task: send promotional message (+ photo or video) to chosen customers.
    Opens its OWN database session.
    """
    async with AsyncSessionLocal() as db:
        try:
            result = await db.execute(
                select(Promotion)
                .where(Promotion.id == promotion_id)
                .options(selectinload(Promotion.product))
            )
            promo = result.scalar_one_or_none()
            if not promo:
                logger.error(f"Promotion {promotion_id} not found in _broadcast")
                return

            customer_ids: List[uuid.UUID] = []
            if promo.recipient_customer_ids:
                try:
                    raw = json.loads(promo.recipient_customer_ids)
                    customer_ids = [uuid.UUID(str(cid)) for cid in raw]
                except Exception as e:
                    logger.error(f"Failed to parse recipient_customer_ids: {e}")

            if not customer_ids:
                logger.warning(f"Promotion {promotion_id}: no recipients, aborting")
                promo.status = PromotionStatus.cancelled
                await db.commit()
                return

            customers_result = await db.execute(
                select(Customer).where(
                    Customer.id.in_(customer_ids),
                    Customer.business_id == business_id,
                    Customer.is_blocked == False,
                )
            )
            customers = customers_result.scalars().all()

            promo.status = PromotionStatus.sending
            promo.recipient_count = len(customers)
            await db.commit()

            product        = promo.product
            text_body      = _build_promo_message(promo, product)
            media_url, media_type = _get_promotion_media(promo, product)

            delivered = 0
            total     = len(customers)

            for i, customer in enumerate(customers):
                phone = customer.whatsapp_phone
                ok = False
                try:
                    if media_type == "video":
                        # Send video — primary attempt then direct fallback
                        ok = await _send_video_message(instance_id, phone, media_url, text_body)
                        if not ok:
                            ok = await _send_media_direct(instance_id, phone, media_url, "video", text_body, "video/mp4")

                    elif media_type == "image":
                        # Send image — primary then direct fallback
                        try:
                            resp = await whatsapp_service.send_image_message(
                                phone_number_id=instance_id,
                                access_token=settings.EVOLUTION_API_KEY,
                                to=phone,
                                image_url=media_url,
                                caption=text_body,
                            )
                            if resp and resp.status_code < 400:
                                ok = True
                            else:
                                ok = await _send_media_direct(instance_id, phone, media_url, "image", text_body)
                        except Exception as img_err:
                            logger.warning(f"send_image_message failed for {phone}: {img_err} — direct fallback")
                            ok = await _send_media_direct(instance_id, phone, media_url, "image", text_body)

                    else:
                        # Text-only
                        await whatsapp_service.send_text_message(
                            phone_number_id=instance_id,
                            access_token=settings.EVOLUTION_API_KEY,
                            to=phone,
                            text=text_body,
                        )
                        ok = True

                except Exception as e:
                    logger.warning(f"Promo {promotion_id}: exception for {phone}: {e}")

                if ok:
                    delivered += 1
                    logger.info(f"Promo {promotion_id}: sent to {phone} ({delivered}/{total})")
                else:
                    logger.warning(f"Promo {promotion_id}: send failed for {phone}")

                # Anti-spam jitter (~30 msgs/min max)
                if i < total - 1:
                    await asyncio.sleep(random.uniform(1.5, 3.0))

            promo.delivered_count = delivered
            promo.status  = PromotionStatus.sent
            promo.sent_at = datetime.now(timezone.utc).replace(tzinfo=None)
            await db.commit()
            logger.info(f"Promotion {promotion_id} completed: {delivered}/{total} delivered ({media_type})")

        except Exception as e:
            await db.rollback()
            logger.error(f"_broadcast failed for promotion {promotion_id}: {e}", exc_info=True)


# ── Endpoints ──────────────────────────────────────────────────────────────────

@router.get("/", response_model=List[PromotionOut])
async def list_promotions(
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Promotion)
        .where(Promotion.business_id == business.id)
        .options(selectinload(Promotion.product))
        .order_by(Promotion.created_at.desc())
    )
    return result.scalars().all()


@router.post("/", response_model=PromotionOut)
async def create_promotion(
    data: PromotionCreate,
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    if data.product_id:
        prod_result = await db.execute(
            select(Product).where(Product.id == data.product_id, Product.business_id == business.id)
        )
        if not prod_result.scalar_one_or_none():
            raise HTTPException(status_code=404, detail="Produk tidak ditemukan")

    recipient_json = None
    if data.recipient_customer_ids:
        recipient_json = json.dumps([str(cid) for cid in data.recipient_customer_ids])

    promo = Promotion(
        business_id=business.id,
        title=data.title,
        message=data.message,
        product_id=data.product_id,
        discount_amount=data.discount_amount,
        image_url=data.image_url,
        video_url=data.video_url,
        recipient_customer_ids=recipient_json,
        scheduled_at=data.scheduled_at,
        expires_at=data.expires_at,
        status=PromotionStatus.scheduled if data.scheduled_at else PromotionStatus.draft,
    )
    db.add(promo)
    await db.commit()
    await db.refresh(promo)

    result = await db.execute(
        select(Promotion).where(Promotion.id == promo.id).options(selectinload(Promotion.product))
    )
    return result.scalar_one()


@router.post("/{promotion_id}/send")
async def send_promotion_now(
    promotion_id: uuid.UUID,
    background_tasks: BackgroundTasks,
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Promotion).where(Promotion.id == promotion_id, Promotion.business_id == business.id)
    )
    promo = result.scalar_one_or_none()
    if not promo:
        raise HTTPException(status_code=404, detail="Promosi tidak ditemukan")
    if promo.status == PromotionStatus.sent:
        raise HTTPException(status_code=400, detail="Sudah dikirim")
    if promo.status == PromotionStatus.sending:
        raise HTTPException(status_code=400, detail="Sedang dalam proses pengiriman")
    if not business.evolution_instance_id:
        raise HTTPException(status_code=400, detail="WhatsApp belum terhubung")
    if not promo.recipient_customer_ids:
        raise HTTPException(status_code=400, detail="Belum ada penerima yang dipilih")

    background_tasks.add_task(_broadcast, promo.id, business.id, business.evolution_instance_id)
    return {"message": "Pengiriman promosi dimulai di latar belakang"}


@router.delete("/{promotion_id}")
async def delete_promotion(
    promotion_id: uuid.UUID,
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Promotion).where(Promotion.id == promotion_id, Promotion.business_id == business.id)
    )
    promo = result.scalar_one_or_none()
    if not promo:
        raise HTTPException(status_code=404, detail="Tidak ditemukan")
    if promo.status == PromotionStatus.sending:
        raise HTTPException(status_code=400, detail="Sedang mengirim, tidak bisa dihapus")
    await db.delete(promo)
    await db.commit()
    return {"ok": True}