"""
app/services/message_processor.py
v11 — fixes:
  - db.commit() after appointment/order so they survive even if WhatsApp send fails.
  - [PRODUIT:] image only fires once per product per conversation.
"""
import json
import re
import logging
import uuid
from datetime import datetime, timezone
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.models.business import Business, BusinessType
from app.models.customer import Customer
from app.models.conversation import Conversation, ConversationState
from app.models.message import Message, MessageDirection, MessageType
from app.models.product import Product
from app.services import whatsapp_service, ai_service
from app.services.speech_service import detect_intent
from app.config import settings

logger = logging.getLogger(__name__)

LANGUAGE = "indonesian"

COMMERCE_TYPES = {BusinessType.PRODUCTS_SELLER}
FNB_TYPES      = {BusinessType.FNB}
SERVICE_CATALOGUE_TYPES = {
    BusinessType.TRANSPORT,
    BusinessType.HEALTH,
    BusinessType.EDUCATION,
    BusinessType.REAL_ESTATE,
    BusinessType.EVENTS,
}
ALL_CATALOGUE_TYPES = COMMERCE_TYPES | FNB_TYPES | SERVICE_CATALOGUE_TYPES
APPOINTMENT_TYPES   = SERVICE_CATALOGUE_TYPES
INFO_TYPES          = {BusinessType.SERVICE_INFORMATION, BusinessType.CUSTOM}

APPOINTMENT_KEYWORDS = {
    "pendaftaran", "janji temu", "kunjungan",
    "penawaran / reservasi", "penawaran", "reservasi",
}


def get_now_naive():
    return datetime.now(timezone.utc).replace(tzinfo=None)


# ── Customer helpers ───────────────────────────────────────────────────────────

async def get_or_create_customer(
    db: AsyncSession,
    business_id: uuid.UUID,
    whatsapp_jid: str,
    raw_jid: str | None = None,
) -> Customer:
    async def _lookup(val: str) -> Customer | None:
        r = await db.execute(
            select(Customer)
            .where(Customer.business_id == business_id, Customer.whatsapp_phone == val)
            .order_by(Customer.last_seen.desc()).limit(1)
        )
        return r.scalars().first()

    customer = await _lookup(whatsapp_jid)
    if not customer and raw_jid and raw_jid != whatsapp_jid:
        customer = await _lookup(raw_jid)
        if customer:
            customer.whatsapp_phone = whatsapp_jid
    if not customer:
        bare = whatsapp_jid.split("@")[0]
        customer = await _lookup(bare)
        if customer:
            customer.whatsapp_phone = whatsapp_jid
    if not customer:
        customer = Customer(
            id=uuid.uuid4(), business_id=business_id,
            whatsapp_phone=whatsapp_jid,
            created_at=get_now_naive(), last_seen=get_now_naive(),
        )
        db.add(customer)
        await db.flush()
        logger.info(f"New customer: {whatsapp_jid}")
    else:
        customer.last_seen = get_now_naive()
    return customer


async def get_or_create_conversation(
    db: AsyncSession,
    business_id: uuid.UUID,
    customer_id: uuid.UUID,
) -> Conversation:
    r = await db.execute(
        select(Conversation)
        .where(
            Conversation.business_id == business_id,
            Conversation.customer_id == customer_id,
            Conversation.state != ConversationState.COMPLETED,
        )
        .order_by(Conversation.last_message_at.desc()).limit(1)
    )
    conv = r.scalars().first()
    if not conv:
        conv = Conversation(
            id=uuid.uuid4(), business_id=business_id, customer_id=customer_id,
            state=ConversationState.BROWSING,
            started_at=get_now_naive(), last_message_at=get_now_naive(),
        )
        db.add(conv)
        await db.flush()
    return conv


async def load_conversation_history(db: AsyncSession, conversation_id: uuid.UUID) -> list:
    r = await db.execute(
        select(Message)
        .where(Message.conversation_id == conversation_id)
        .order_by(Message.created_at.desc()).limit(10)
    )
    messages = list(reversed(r.scalars().all()))
    return [
        {
            "role": "user" if m.direction == MessageDirection.INBOUND else "assistant",
            "content": m.content or "[media]",
        }
        for m in messages
    ]


# ── Product loader ─────────────────────────────────────────────────────────────

async def _load_products(db: AsyncSession, business_id: uuid.UUID) -> list:
    res = await db.execute(
        select(Product)
        .where(Product.business_id == business_id, Product.is_active == True)
        .options(selectinload(Product.variants))
    )
    return [
        {
            "id":          str(p.id),
            "name":        p.name,
            "price":       float(p.price),
            "stock":       p.stock,
            "unit":        p.unit or "pc",
            "description": getattr(p, "description", None),
            "image_url":   getattr(p, "image_url", None),
            "variants": [
                {"name": v.name, "stock": v.stock, "image_url": v.image_url, "color_hex": v.color_hex}
                for v in p.variants if v.is_active
            ],
        }
        for p in res.scalars().all()
    ]


# ── [COMMANDE:] tag parser ─────────────────────────────────────────────────────

_COMMANDE_TAG_RE = re.compile(
    r"\[COMMANDE:\s*"
    r"(?:produit|produk)=([^|]*)\|"
    r"\s*qte=([^|]*)\|"
    r"\s*couleur=([^|]*)\|"
    r"\s*taille=([^|]*)\|"
    r"\s*nom=([^|]*)\|"
    r"\s*adresse=([^|]*)\|"
    r"(?:\s*tel=([^|]*)\|)?"
    r"(?:\s*paiement=([^|]*)\|)?"
    r"\s*total=([^\]]*)\]",
    re.IGNORECASE,
)


def _parse_commande_tag(ai_reply: str) -> dict | None:
    match = _COMMANDE_TAG_RE.search(ai_reply)
    if not match:
        return None
    raw_tel = (match.group(7) or "").strip()
    return {
        "product_name":     match.group(1).strip(),
        "quantity":         int(match.group(2).strip() or "1"),
        "color":            match.group(3).strip() or None,
        "size":             match.group(4).strip() or None,
        "customer_name":    match.group(5).strip() or None,
        "delivery_address": match.group(6).strip() or None,
        "customer_tel":     raw_tel or None,
        "payment_method":   (match.group(8) or "").strip() or None,
        "total":            float(re.sub(r"[^\d.]", "", match.group(9).strip()) or "0"),
    }


# ── Appointment creator ────────────────────────────────────────────────────────

async def _maybe_create_appointment(
    db: AsyncSession,
    conversation: Conversation,
    customer: Customer,
    parsed: dict,
) -> None:
    from app.models.appointment import Appointment, AppointmentStatus

    # Duplicate guard
    existing_r = await db.execute(
        select(Appointment)
        .where(Appointment.conversation_id == conversation.id)
        .order_by(Appointment.created_at.desc()).limit(1)
    )
    existing = existing_r.scalars().first()
    if existing and existing.status.value != "cancelled":
        logger.info(f"Duplicate appointment blocked for conversation {conversation.id}")
        return

    raw_tel = parsed.get("customer_tel") or ""
    phone = customer.whatsapp_phone if (not raw_tel or raw_tel.upper() == "WHATSAPP") else raw_tel
    notes = f"Via WhatsApp. Pembayaran: {parsed.get('payment_method', '-')}"

    try:
        appointment = Appointment(
            id=uuid.uuid4(),
            business_id=conversation.business_id,
            customer_id=customer.id,
            conversation_id=conversation.id,
            service_name=parsed.get("product_name", ""),
            customer_name=parsed.get("customer_name") or "",
            customer_phone=phone,
            notes=notes,
            status=AppointmentStatus.PENDING,
            created_at=get_now_naive(),
        )
        db.add(appointment)
        await db.flush()
        await db.commit()
        logger.info(
            f"✅ Appointment saved: {parsed.get('customer_name')} — "
            f"{parsed.get('product_name')} | conv={conversation.id}"
        )
    except Exception as e:
        await db.rollback()
        logger.error(f"❌ Appointment FAILED: {e}", exc_info=True)


# ── Order creator ──────────────────────────────────────────────────────────────

async def _maybe_create_order(
    db: AsyncSession,
    conversation: Conversation,
    customer: Customer,
    ai_reply: str,
    products_data: list,
) -> None:
    parsed = _parse_commande_tag(ai_reply)
    if not parsed:
        return

    # Route to appointment if adresse= is a booking keyword
    address_lower = (parsed.get("delivery_address") or "").lower().strip()
    if address_lower in APPOINTMENT_KEYWORDS:
        logger.info(f"→ Routing to appointment (adresse='{address_lower}')")
        await _maybe_create_appointment(db, conversation, customer, parsed)
        return

    # Order dedup
    from app.models.order import Order
    existing_r = await db.execute(
        select(Order)
        .where(Order.conversation_id == conversation.id)
        .options(selectinload(Order.items))
        .order_by(Order.created_at.desc()).limit(1)
    )
    existing = existing_r.scalars().first()
    if existing:
        ep = existing.items[0].product_name.lower() if existing.items else ""
        np = parsed["product_name"].lower()
        if (ep in np or np in ep) and existing.status.value not in ("delivered", "cancelled"):
            logger.info(f"Duplicate order blocked for conversation {conversation.id}")
            return

    product_name_lower = parsed["product_name"].lower()
    matched = next(
        (p for p in products_data if p["name"].lower() in product_name_lower or product_name_lower in p["name"].lower()),
        {"id": "", "name": parsed["product_name"], "price": parsed["total"]},
    )

    raw_tel = parsed.get("customer_tel") or ""
    phone = customer.whatsapp_phone if (not raw_tel or raw_tel.upper() == "WHATSAPP") else raw_tel

    cart = [{
        "product_id":   str(matched.get("id", "")),
        "product_name": matched["name"],
        "quantity":     parsed["quantity"],
        "unit_price":   float(matched.get("price", parsed["total"])),
        "color":        parsed["color"],
        "size":         parsed["size"],
    }]
    total = parsed["total"] or float(matched.get("price", 0)) * parsed["quantity"]

    conversation.pending_cart  = json.dumps(cart)
    conversation.pending_total = str(total)
    await db.flush()

    from app.services.order_service import create_order_from_conversation
    try:
        order = await create_order_from_conversation(
            db, conversation,
            customer_name=parsed["customer_name"],
            customer_phone=phone,
            delivery_address=parsed["delivery_address"],
            customer_language=LANGUAGE,
        )
        await db.commit()
        logger.info(
            f"✅ Order saved: {order.order_number} — "
            f"{parsed['product_name']} x{parsed['quantity']} total:{total:.0f}"
        )
    except Exception as e:
        await db.rollback()
        logger.error(f"❌ Order FAILED: {e}", exc_info=True)


async def _maybe_recover_order_from_history(
    db: AsyncSession,
    conversation: Conversation,
    customer: Customer,
    products_data: list,
) -> None:
    from app.models.order import Order
    existing_r = await db.execute(
        select(Order).where(Order.conversation_id == conversation.id)
        .order_by(Order.created_at.desc()).limit(1)
    )
    existing = existing_r.scalars().first()
    if existing and existing.customer_name:
        return
    r = await db.execute(
        select(Message)
        .where(Message.conversation_id == conversation.id, Message.direction == MessageDirection.OUTBOUND)
        .order_by(Message.created_at.asc())
    )
    for msg in r.scalars().all():
        if msg.content and "[COMMANDE:" in msg.content:
            logger.info(f"Recovering missed [COMMANDE:] from message {msg.id}")
            await _maybe_create_order(db, conversation, customer, msg.content, products_data)
            return


# ── Promotion lookups ──────────────────────────────────────────────────────────

async def _get_active_promotion_for_customer(db, business_id, customer_id, product_ids):
    if not product_ids:
        return None
    from app.models.promotion import Promotion, PromotionStatus
    now = get_now_naive()
    result = await db.execute(
        select(Promotion).where(
            Promotion.business_id == business_id,
            Promotion.status == PromotionStatus.sent,
            Promotion.product_id.in_(product_ids),
            (Promotion.expires_at == None) | (Promotion.expires_at > now),
        ).order_by(Promotion.sent_at.desc()).limit(10)
    )
    cid = str(customer_id)
    for promo in result.scalars().all():
        if not promo.recipient_customer_ids:
            continue
        try:
            if cid in json.loads(promo.recipient_customer_ids):
                return promo
        except Exception:
            continue
    return None


async def _get_expired_promotion_for_customer(db, business_id, customer_id, product_ids):
    if not product_ids:
        return None
    from app.models.promotion import Promotion, PromotionStatus
    now = get_now_naive()
    result = await db.execute(
        select(Promotion).where(
            Promotion.business_id == business_id,
            Promotion.status == PromotionStatus.sent,
            Promotion.product_id.in_(product_ids),
            Promotion.expires_at != None,
            Promotion.expires_at <= now,
        ).order_by(Promotion.sent_at.desc()).limit(10)
    )
    cid = str(customer_id)
    for promo in result.scalars().all():
        if not promo.recipient_customer_ids:
            continue
        try:
            if cid in json.loads(promo.recipient_customer_ids):
                return promo
        except Exception:
            continue
    return None


# ── System prompt router ───────────────────────────────────────────────────────

async def _build_system_blocks(
    db: AsyncSession,
    business: Business,
    customer: Customer,
    intent: str,
    is_first_message: bool,
) -> tuple[list[dict], list, object | None]:
    btype = business.business_type
    products_data: list = []
    active_promotion = None
    common = dict(ai_tone=business.ai_tone or "professional", intent=intent, is_first_message=is_first_message)

    if btype == BusinessType.PRODUCTS_SELLER:
        products_data = await _load_products(db, business.id)
        product_ids   = [uuid.UUID(p["id"]) for p in products_data if p["id"]]
        promo = await _get_active_promotion_for_customer(db, business.id, customer.id, product_ids)
        is_expired = False
        if not promo:
            promo = await _get_expired_promotion_for_customer(db, business.id, customer.id, product_ids)
            if promo:
                is_expired = True
        if promo:
            pp = next((p for p in products_data if uuid.UUID(p["id"]) == promo.product_id), None)
            if pp:
                discounted = max(pp["price"] - float(promo.discount_amount or 0), 0)
                active_promotion = {
                    "product_name": pp["name"], "original_price": pp["price"],
                    "discount_amount": float(promo.discount_amount or 0),
                    "discounted_price": discounted,
                    "expires_at": promo.expires_at.strftime("%d/%m/%Y %H:%M") if promo.expires_at else None,
                    "is_expired": is_expired,
                }
        blocks = ai_service.build_product_seller_system_prompt(
            business_name=business.name, products=products_data,
            payment_instructions=business.payment_instructions,
            active_promotion=active_promotion, **common,
        )

    elif btype == BusinessType.FNB:
        products_data = await _load_products(db, business.id)
        blocks = ai_service.build_fnb_system_prompt(
            business_name=business.name, products=products_data,
            payment_instructions=business.payment_instructions,
            description=business.description or "", faq=business.faq or "", **common,
        )

    elif btype == BusinessType.TRANSPORT:
        products_data = await _load_products(db, business.id)
        blocks = ai_service.build_transport_system_prompt(
            business_name=business.name, routes=products_data,
            payment_instructions=business.payment_instructions or "",
            description=business.description or "", faq=business.faq or "", **common,
        )

    elif btype == BusinessType.HEALTH:
        products_data = await _load_products(db, business.id)
        blocks = ai_service.build_health_system_prompt(
            business_name=business.name, services=products_data,
            payment_instructions=business.payment_instructions or "",
            description=business.description or "", faq=business.faq or "", **common,
        )

    elif btype == BusinessType.EDUCATION:
        products_data = await _load_products(db, business.id)
        blocks = ai_service.build_education_system_prompt(
            business_name=business.name, courses=products_data,
            payment_instructions=business.payment_instructions or "",
            description=business.description or "", faq=business.faq or "", **common,
        )

    elif btype == BusinessType.REAL_ESTATE:
        products_data = await _load_products(db, business.id)
        blocks = ai_service.build_real_estate_system_prompt(
            business_name=business.name, listings=products_data,
            payment_instructions=business.payment_instructions or "",
            description=business.description or "", faq=business.faq or "", **common,
        )

    elif btype == BusinessType.EVENTS:
        products_data = await _load_products(db, business.id)
        blocks = ai_service.build_events_system_prompt(
            business_name=business.name, services=products_data,
            payment_instructions=business.payment_instructions or "",
            description=business.description or "", faq=business.faq or "", **common,
        )

    else:
        blocks = ai_service.build_information_business_system_prompt(
            business_name=business.name,
            description=business.description or "", faq=business.faq or "", **common,
        )

    return blocks, products_data, active_promotion


# ── Photo helpers ──────────────────────────────────────────────────────────────

def _build_photo_caption(product: dict) -> str:
    price_fmt = f"{product['price']:,.0f}".replace(",", ".")
    unit  = product.get("unit", "pc")
    stock = product.get("stock", 0)
    desc  = product.get("description") or ""
    caption = f"📸 {product['name']}\n"
    if desc:
        caption += f"{desc}\n"
    caption += f"Harga: Rp {price_fmt} / {unit}\n"
    caption += f"Stok: {stock} {unit} tersedia"
    variants = [v for v in (product.get("variants") or []) if v.get("stock", 0) > 0]
    if variants:
        caption += "\n\nVarian:"
        for v in variants[:5]:
            caption += f"\n• {v['name']} ({v['stock']} tersedia)"
    return caption


def _build_no_photo_message(product: dict) -> str:
    return (
        f"Maaf, foto untuk {product['name']} belum tersedia. "
        f"Harga: Rp {product['price']:,.0f}. Insya Allah segera kami tambahkan!"
    )


async def _send_image_direct(instance_name: str, to: str, image_url: str, caption: str = "") -> bool:
    import httpx as _httpx
    try:
        async with _httpx.AsyncClient(timeout=15) as c:
            resp = await c.post(
                f"{settings.EVOLUTION_API_URL}/message/sendMedia/{instance_name}",
                json={"number": to, "mediatype": "image", "mimetype": "image/jpeg",
                      "media": image_url, "caption": caption},
                headers={"apikey": settings.EVOLUTION_API_KEY, "Content-Type": "application/json"},
            )
            return resp.status_code < 400
    except Exception as e:
        logger.error(f"Direct image send error: {e}")
        return False


async def _try_send_image(business: Business, customer: Customer, image_url: str, caption: str) -> bool:
    try:
        resp = await whatsapp_service.send_image_message(
            phone_number_id=business.evolution_instance_id,
            access_token=settings.EVOLUTION_API_KEY,
            to=customer.whatsapp_phone,
            image_url=image_url, caption=caption,
        )
        if resp and resp.status_code < 400:
            return True
    except Exception as e:
        logger.warning(f"Primary image send failed ({e}), trying fallback")
    return await _send_image_direct(
        business.evolution_instance_id, customer.whatsapp_phone, image_url, caption
    )


async def _resolve_and_send_product_image(
    business: Business,
    customer: Customer,
    raw_reply: str,
    products_data: list,
) -> bool:
    """Only fires when AI explicitly added [PRODUIT:] tag."""
    mentioned = ai_service.extract_mentioned_product(raw_reply, products_data)
    if not mentioned:
        return False
    image_url = mentioned.get("image_url")
    if image_url and image_url.startswith("http://localhost"):
        image_url = None
    if image_url:
        caption = _build_photo_caption(mentioned)
        sent = await _try_send_image(business, customer, image_url, caption)
        logger.info(f"Photo {'sent' if sent else 'FAILED'} for: {mentioned['name']}")
        return sent
    else:
        await whatsapp_service.send_text_message(
            phone_number_id=business.evolution_instance_id,
            access_token=settings.EVOLUTION_API_KEY,
            to=customer.whatsapp_phone,
            text=_build_no_photo_message(mentioned),
        )
        return True


# ── Main pipeline ──────────────────────────────────────────────────────────────

async def process_text_message(
    db: AsyncSession,
    business: Business,
    conversation: Conversation,
    customer: Customer,
    text: str,
    whatsapp_message_id: str,
) -> None:
    intent = detect_intent(text)
    logger.info(f"Text intent={intent} | '{text[:60]}'")

    db.add(Message(
        id=uuid.uuid4(), conversation_id=conversation.id,
        direction=MessageDirection.INBOUND, message_type=MessageType.TEXT,
        content=text, whatsapp_message_id=whatsapp_message_id,
        created_at=get_now_naive(),
    ))
    conversation.last_message_at = get_now_naive()

    if not conversation.ai_enabled:
        logger.info(f"AI disabled for conversation {conversation.id}")
        return

    history          = await load_conversation_history(db, conversation.id)
    is_first_message = len(history) == 0

    # Check if this product image was already sent in this conversation
    already_sent_products: set[str] = set()
    for msg in history:
        content = msg.get("content", "")
        if "[PRODUIT:" in content:
            tag = re.search(r"\[PRODUIT:\s*(.+?)\]", content, re.IGNORECASE)
            if tag:
                already_sent_products.add(tag.group(1).strip().lower())

    system_blocks, products_data, active_promotion = await _build_system_blocks(
        db=db, business=business, customer=customer,
        intent=intent, is_first_message=is_first_message,
    )

    raw_reply = ai_service.get_ai_reply(
        system_blocks=system_blocks,
        conversation_history=history,
        new_message=text,
    )

    has_commande = "[COMMANDE:" in raw_reply
    has_produit  = "[PRODUIT:"  in raw_reply
    logger.info(f"has_commande={has_commande} has_produit={has_produit} | '{raw_reply[:300]}'")

    # Strip tags from visible reply
    ai_reply = re.sub(r"\[COMMANDE:[^\]]+\]", "", ai_service.clean_product_tag(raw_reply)).strip()

    # ── Send product image — only if [PRODUIT:] tag AND not sent before ───────
    photo_sent = False
    if has_produit and business.business_type in ALL_CATALOGUE_TYPES and products_data:
        tag_match = re.search(r"\[PRODUIT:\s*(.+?)\]", raw_reply, re.IGNORECASE)
        tagged_name = tag_match.group(1).strip().lower() if tag_match else ""
        if tagged_name not in already_sent_products:
            photo_sent = await _resolve_and_send_product_image(
                business=business, customer=customer,
                raw_reply=raw_reply, products_data=products_data,
            )
        else:
            logger.info(f"Photo already sent for '{tagged_name}' — skipping duplicate")

    # ── Process [COMMANDE:] → Order or Appointment ────────────────────────────
    if has_commande:
        await _maybe_create_order(
            db=db, conversation=conversation, customer=customer,
            ai_reply=raw_reply, products_data=products_data,
        )
    elif business.business_type in COMMERCE_TYPES | FNB_TYPES:
        await _maybe_recover_order_from_history(
            db=db, conversation=conversation, customer=customer,
            products_data=products_data,
        )

    # ── Send text reply ────────────────────────────────────────────────────────
    await whatsapp_service.send_text_message(
        phone_number_id=business.evolution_instance_id,
        access_token=settings.EVOLUTION_API_KEY,
        to=customer.whatsapp_phone,
        text=ai_reply,
    )

    db.add(Message(
        id=uuid.uuid4(), conversation_id=conversation.id,
        direction=MessageDirection.OUTBOUND, message_type=MessageType.TEXT,
        content=raw_reply, created_at=get_now_naive(),
    ))

    logger.info(
        f"[{business.name}] ({business.business_type.value}) → {customer.whatsapp_phone} | "
        f"intent={intent} first={is_first_message} photo={photo_sent} commande={has_commande}"
    )


# ── Order status notification ──────────────────────────────────────────────────

_STATUS_MESSAGES = {
    "paid":       "✅ Pembayaran pesanan #{order_number} dikonfirmasi! Kami siapkan segera, Insya Allah.",
    "processing": "🔧 Pesanan #{order_number} sedang dipersiapkan.",
    "shipped":    "🚗 Pesanan #{order_number} dalam perjalanan! Kurir segera tiba, Insya Allah.",
    "delivered":  "📦 Pesanan #{order_number} telah diterima! Terima kasih 🙏",
    "cancelled":  "❌ Pesanan #{order_number} dibatalkan. Hubungi kami jika ada pertanyaan.",
}


async def send_order_status_message(order, business) -> bool:
    status = order.status if isinstance(order.status, str) else order.status.value
    template = _STATUS_MESSAGES.get(status)
    if not template or not order.customer_phone or not business.evolution_instance_id:
        return False
    text = template.replace("{order_number}", order.order_number)
    try:
        await whatsapp_service.send_text_message(
            phone_number_id=business.evolution_instance_id,
            access_token=settings.EVOLUTION_API_KEY,
            to=order.customer_phone, text=text,
        )
        logger.info(f"Status message sent to {order.customer_phone}: {status}")
        return True
    except Exception as e:
        logger.error(f"Status message failed: {e}")
        return False