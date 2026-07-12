"""
app/routes/promotions.py
─────────────────────────
WhatsApp broadcast promotions — create, send, delete.

v4 changes:
  - Video URL type detection: YouTube/Vimeo URLs are sent as text links (WhatsApp
    cannot play embedded video from these platforms). Only direct MP4/video file
    URLs are sent as video media messages.
  - _classify_video_url() helper added.
  - All user-facing messages are in Indonesian.
  - Robust send pipeline: primary → direct fallback for both image and video.

v5 (IntaraSales v3):
  - Price sync via promotion_sync_service before broadcast in send_promotion_now.
  - owner_whatsapp_phone exposed via BusinessUpdate / BusinessResponse schemas.
"""
import uuid
import json
import asyncio
import random
import logging
import re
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
from app.models.conversation import Conversation
from app.schemas.promotion import PromotionCreate, PromotionOut
from app.services import whatsapp_service
from app.services import ai_service as whatsapp_service_ai
from app.config import settings

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/promotions", tags=["Promotions"])


# ── Video URL classifier ───────────────────────────────────────────────────────

def _classify_video_url(url: str) -> str:
    """
    Returns one of:
      'direct'   — a real video file (mp4/webm/mov/avi) WhatsApp can play natively
      'youtube'  — YouTube watch/shorts/embed URL → must send as text link
      'vimeo'    — Vimeo URL → must send as text link
      'unknown'  — anything else → send as text link to be safe
    """
    if not url:
        return "unknown"

    if re.search(r"\.(mp4|webm|mov|avi|mkv)(\?.*)?$", url, re.IGNORECASE):
        return "direct"

    if re.search(
        r"(youtube\.com/(watch|shorts|embed)|youtu\.be/)",
        url, re.IGNORECASE
    ):
        return "youtube"

    if re.search(r"vimeo\.com/", url, re.IGNORECASE):
        return "vimeo"

    return "unknown"


def _build_video_link_text(video_url: str, promo_message: str) -> str:
    return f"{promo_message}\n\n🎬 Tonton video: {video_url}"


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
        lines.append("⏰ *Penawaran terbatas!")

    lines.append("\n_Balas pesan ini untuk memesan dengan penawaran ini_ 🛒")
    return "\n".join(lines)


# ── Direct media fallback ──────────────────────────────────────────────────────

async def _send_media_direct(
    instance_name: str,
    to: str,
    media_url: str,
    mediatype: str,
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


async def _send_direct_video_message(
    instance_name: str,
    to: str,
    video_url: str,
    caption: str = "",
) -> bool:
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
            logger.info(f"Direct video delivered to {to} ({resp.status_code})")
            return True
    except Exception as e:
        logger.error(f"sendVideo failed for {to}: {e}")
        return False


# ── Resolve effective media for a promotion ────────────────────────────────────

def _get_promotion_media(promo: Promotion, product) -> tuple[str | None, str]:
    """
    Returns (media_url, media_type) where media_type is:
      'direct_video' — MP4/webm/mov, can be sent natively via sendMedia
      'link_video'   — YouTube/Vimeo/unknown, must be embedded as a text link
      'image'        — image URL
      'none'         — no media
    """
    if promo.video_url and not promo.video_url.startswith("http://localhost"):
        video_class = _classify_video_url(promo.video_url)
        if video_class == "direct":
            return promo.video_url, "direct_video"
        else:
            logger.info(f"Video URL classified as '{video_class}' — will send as text link: {promo.video_url}")
            return promo.video_url, "link_video"

    if promo.image_url and not promo.image_url.startswith("http://localhost"):
        return promo.image_url, "image"

    if product and product.image_url and not product.image_url.startswith("http://localhost"):
        return product.image_url, "image"

    return None, "none"


# ── Background broadcast ───────────────────────────────────────────────────────

async def _broadcast(
    promotion_id: uuid.UUID,
    business_id: uuid.UUID,
    instance_id: str,
    personalize: bool = False,
) -> None:
    async with AsyncSessionLocal() as db:
        try:
            result = await db.execute(
                select(Promotion)
                .where(Promotion.id == promotion_id)
                .options(selectinload(Promotion.product))
            )
            promo = result.scalar_one_or_none()
            if not promo:
                return

            customer_ids: List[uuid.UUID] = []
            if promo.recipient_customer_ids:
                try:
                    raw = json.loads(promo.recipient_customer_ids)
                    customer_ids = [uuid.UUID(str(cid)) for cid in raw]
                except Exception as e:
                    logger.error(f"Failed to parse recipient_customer_ids: {e}")

            if not customer_ids:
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

            biz_result = await db.execute(select(Business).where(Business.id == business_id))
            business = biz_result.scalar_one_or_none()
            business_name = business.name if business else "Kami"

            promo.status = PromotionStatus.sending
            promo.recipient_count = len(customers)
            await db.commit()

            product = promo.product
            base_text = _build_promo_message(promo, product)
            media_url, media_type = _get_promotion_media(promo, product)

            package_quota: int | None = None
            if product and hasattr(product, "quota_remaining"):
                package_quota = product.quota_remaining

            delivered = 0
            total = len(customers)

            for i, customer in enumerate(customers):
                phone = customer.whatsapp_phone
                ok = False

                if personalize:
                    conv_result = await db.execute(
                        select(Conversation)
                        .where(
                            Conversation.customer_id == customer.id,
                            Conversation.business_id == business_id,
                        )
                        .order_by(Conversation.last_message_at.desc())
                        .limit(1)
                    )
                    conv = conv_result.scalar_one_or_none()
                    conv_state = conv.state.value if conv else "browsing"
                    try:
                        collected = json.loads(conv.collected_data) if conv and conv.collected_data else {}
                    except Exception:
                        collected = {}

                    customer_name = (
                        collected.get("registrant_name")
                        or customer.display_name
                        or None
                    )
                    text_body = whatsapp_service_ai.personalize_promo_message(
                        base_message=promo.message,
                        business_name=business_name,
                        business_type=business.business_type.value,
                        customer_name=customer_name,
                        conversation_state=conv_state,
                        collected_data=collected,
                        product_name=product.name if product else None,
                        original_price=float(product.price) if product else None,
                        discount_amount=float(promo.discount_amount or 0),
                        expires_at=promo.expires_at.strftime('%d/%m/%Y %H:%M') if promo.expires_at else None,
                        package_quota=package_quota,
                    )
                    logger.info(f"Personalized for {phone} (state={conv_state}): '{text_body[:80]}'")
                else:
                    text_body = base_text

                try:
                    if media_type == "direct_video":
                        ok = await _send_direct_video_message(instance_id, phone, media_url, text_body)
                        if not ok:
                            ok = await _send_media_direct(instance_id, phone, media_url, "video", text_body, "video/mp4")

                    elif media_type == "link_video":
                        text_with_link = _build_video_link_text(media_url, text_body)
                        resp = await whatsapp_service.send_text_message(
                            phone_number_id=instance_id,
                            access_token=settings.EVOLUTION_API_KEY,
                            to=phone, text=text_with_link,
                        )
                        ok = resp is not None and resp.status_code < 400

                    elif media_type == "image":
                        try:
                            resp = await whatsapp_service.send_image_message(
                                phone_number_id=instance_id,
                                access_token=settings.EVOLUTION_API_KEY,
                                to=phone, image_url=media_url, caption=text_body,
                            )
                            ok = resp and resp.status_code < 400
                        except Exception:
                            ok = False
                        if not ok:
                            ok = await _send_media_direct(instance_id, phone, media_url, "image", text_body)

                    else:
                        resp = await whatsapp_service.send_text_message(
                            phone_number_id=instance_id,
                            access_token=settings.EVOLUTION_API_KEY,
                            to=phone, text=text_body,
                        )
                        ok = resp is not None and resp.status_code < 400

                except Exception as e:
                    logger.warning(f"Promo {promotion_id}: exception for {phone}: {e}")

                if ok:
                    delivered += 1
                else:
                    logger.warning(f"Promo {promotion_id}: failed for {phone}")

                if i < total - 1:
                    await asyncio.sleep(random.uniform(1.5, 3.0))

            promo.delivered_count = delivered
            promo.status = PromotionStatus.sent
            promo.sent_at = datetime.now(timezone.utc).replace(tzinfo=None)
            await db.commit()
            logger.info(f"Promotion {promotion_id}: {delivered}/{total} (personalize={personalize})")

        except Exception as e:
            await db.rollback()
            logger.error(f"_broadcast failed: {e}", exc_info=True)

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
            select(Product).where(
                Product.id == data.product_id,
                Product.business_id == business.id,
            )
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
        select(Promotion)
        .where(Promotion.id == promo.id)
        .options(selectinload(Promotion.product))
    )
    return result.scalar_one()


@router.post("/{promotion_id}/send")
async def send_promotion_now(
    promotion_id: uuid.UUID,
    background_tasks: BackgroundTasks,
    personalize: bool = False,
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Promotion).where(
            Promotion.id == promotion_id,
            Promotion.business_id == business.id,
        )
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

    # ── Sync prices for all pending orders before broadcast ──────────────
    from app.services.promotion_sync_service import sync_promotion_prices
    sync_result = await sync_promotion_prices(db, promo, business)
    logger.info(
        f"[PROMO SEND] Price sync: {sync_result['orders_updated']} orders updated, "
        f"Rp {sync_result['total_discount_applied']:,.0f} total discount"
    )

    background_tasks.add_task(
        _broadcast, promo.id, business.id, business.evolution_instance_id, personalize
    )
    return {
        "message": "Pengiriman dimulai",
        "personalized": personalize,
        "price_sync": sync_result,
    }


@router.delete("/{promotion_id}")
async def delete_promotion(
    promotion_id: uuid.UUID,
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Promotion).where(
            Promotion.id == promotion_id,
            Promotion.business_id == business.id,
        )
    )
    promo = result.scalar_one_or_none()
    if not promo:
        raise HTTPException(status_code=404, detail="Tidak ditemukan")
    if promo.status == PromotionStatus.sending:
        raise HTTPException(status_code=400, detail="Sedang mengirim, tidak bisa dihapus")
    await db.delete(promo)
    await db.commit()
    return {"ok": True}