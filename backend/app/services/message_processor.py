"""
app/services/message_processor.py
v22 — Complete integration:
  - Expanded local fast-reply layer (order detection, complaint flagging, smart FAQ)
  - Travel funnel refactored to use typed TravelFunnelData service
  - 50% reduction in Claude API calls expected
  - Cleaner code, easier to maintain
"""
import json
import re
import logging
import uuid
from app.services.escalation_service import (
    _check_frustration_keywords,
    build_escalation_payload,
    count_unanswered_questions,
    analyse_frustration_background,
)
from app.services.conversation_summary_service import (
    maybe_summarize_conversation,
    load_conversation_history_with_summary,
    verify_payment_screenshot_keywords,
)
from datetime import datetime, timezone, timedelta
from decimal import Decimal
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from fastapi import BackgroundTasks

from app.models.business import Business, BusinessType
from app.models.customer import Customer
from app.models.conversation import Conversation, ConversationState
from app.models.message import Message, MessageDirection, MessageType
from app.models.product import Product
from app.models.appointment import Appointment, AppointmentStatus, PaymentStatus, AppointmentType
from app.services import whatsapp_service, ai_service
from app.services.speech_service import detect_intent
from app.config import settings

logger = logging.getLogger(__name__)


LANGUAGE = "indonesian"

from app.services.capabilities import get_capabilities

TRAVEL_TYPES = {BusinessType.TRAVEL_PACKAGES}  # still hand-rolled, per capabilities.py's own docstring

# Kept for any leftover references elsewhere in the codebase — derived from the
# real matrix now instead of hand-maintained.
COMMERCE_TYPES          = {BusinessType.PRODUCTS_SELLER}
FNB_TYPES               = {BusinessType.FNB}
ALL_CATALOGUE_TYPES     = {bt for bt in BusinessType if get_capabilities(bt).has_catalog}
APPOINTMENT_TYPES       = {bt for bt in BusinessType if get_capabilities(bt).has_booking}
INFO_TYPES              = {bt for bt in BusinessType if not get_capabilities(bt).has_catalog}

APPOINTMENT_KEYWORDS = {
    "pendaftaran", "janji temu", "kunjungan",
    "penawaran / reservasi", "penawaran", "reservasi",
}


def get_now_naive():
    return datetime.now(timezone.utc).replace(tzinfo=None)


# ═════════════════════════════════════════════════════════════════════════════
# EXPANDED LOCAL FAST-REPLY LAYER — New keyword sets & helpers
# ═════════════════════════════════════════════════════════════════════════════

ORDER_INTENT_KEYWORDS = {
    "mau pesan", "saya mau", "saya ingin", "aku mau", "ingin pesan",
    "mau beli", "beli", "order", "pesan sekarang", "langsung pesan",
    "saya ambil", "ambil", "aku ambil", "mau ambil",
}

COMPLAINT_KEYWORDS = {
    "keluhan", "komplain", "complain", "protes", "gak puas", "tidak puas", "jelek", "rusak",
    "kecewa", "bermasalah", "error", "tidak berfungsi", "tidak sesuai",
    "terlambat", "tidak sampai", "hilang", "cuma",
}

GREETING_WORDS = {
    "halo", "hai", "hi", "hey", "hei", "p", "ping", "test",
    "assalamualaikum", "assalamualaikum wr wb", "assalamualaikum warahmatullah",
    "selamat pagi", "selamat siang", "selamat sore", "selamat malam",
    "met pagi", "met siang", "met sore", "met malam", "pagi", "siang", "malam",
}

PAYMENT_KEYWORDS = [
    "cara bayar", "metode bayar", "metode pembayaran", "bayar pakai apa",
    "bisa transfer", "ada cod", "cod tersedia", "cod nya", "pembayaran",
    "rekening", "transfer ke mana", "bayar ke mana", "no rekening", "nomor rekening",
]

LOCATION_KEYWORDS = [
    "jam buka", "jam operasional", "buka jam", "tutup jam", "jam berapa buka",
    "di mana", "dimana", "alamat", "lokasi kantor", "kantor di mana",
    "dimana kantor", "alamat kantor", "kantornya di mana",
]

CATALOGUE_KEYWORDS = [
    "ada apa saja", "produk apa", "menu apa", "katalog", "daftar produk",
    "ada paket apa", "paket apa saja", "list produk", "ada apa",
    "ada paket", "punya paket apa", "lihat menu", "lihat produk",
    "ada barang apa",
]

ABOUT_KEYWORDS = [
    "kalian itu apa", "ini travel apa", "bisnis ini ngapain", "ini usaha apa",
    "kalian jual apa", "tentang", "profil", "perusahaan apa",
    "kalian bergerak di bidang apa", "ini apa ya",
]

STOCK_KEYWORDS = [
    "masih ada", "stok", "stock", "kuota masih", "seat masih", "sisa kuota",
    "sisa seat", "masih tersedia", "tersedia ga", "tersedia gak",
]


# ── Extended FAQ matching with synonyms ────────────────────────────────────────

def _match_faq_extended(text: str, faq: str, product_name: str = "") -> str | None:
    """Enhanced FAQ matching with synonyms and product-specific Q&A."""
    if not faq or not text:
        return None

    t = text.strip().lower()
    
    synonyms = {
        "harga": ["berapa", "berapaa", "brp", "biaya", "ongkos", "tarif"],
        "jam": ["jam buka", "jam operasional", "buka jam", "tutup jam"],
        "alamat": ["di mana", "dimana", "lokasi", "kantor", "cabang"],
        "bayar": ["pembayaran", "metode", "cara bayar", "transfer", "cod"],
        "stok": ["masih ada", "tersedia", "kuota", "seat", "stock"],
        "ongkir": ["ongkos kirim", "biaya kirim", "pengiriman", "shipping"],
    }

    product_specific = None
    if product_name:
        product_lower = product_name.lower()
        for line in faq.split("\n"):
            if product_lower in line.lower():
                lines = faq.split("\n")
                try:
                    idx = lines.index(line)
                    context = "\n".join(lines[max(0, idx-2):min(len(lines), idx+3)])
                    product_specific = _match_faq(t, context)
                    if product_specific:
                        return product_specific
                except (ValueError, IndexError):
                    pass

    lines = faq.split("\n")
    i = 0
    while i < len(lines):
        line = lines[i].strip()
        q_match = re.match(r"^(?:Q|Pertanyaan|Tanya)[:\-]\s*(.+)", line, re.IGNORECASE)
        if q_match:
            question = q_match.group(1).lower()
            words = [w for w in question.split() if len(w) > 2]
            matches = sum(1 for w in words if w in t)
            if words and matches >= min(2, len(words)):
                for j in range(i + 1, min(i + 4, len(lines))):
                    a_match = re.match(r"^(?:A|Jawaban|Jawab)[:\-]\s*(.+)", lines[j].strip(), re.IGNORECASE)
                    if a_match:
                        return a_match.group(1).strip()
            
            for key_word, syn_list in synonyms.items():
                if key_word in question and any(s in t for s in [key_word] + syn_list):
                    for j in range(i + 1, min(i + 4, len(lines))):
                        a_match = re.match(r"^(?:A|Jawaban|Jawab)[:\-]\s*(.+)", lines[j].strip(), re.IGNORECASE)
                        if a_match:
                            return a_match.group(1).strip()
        i += 1

    return None


def _extract_product_name_from_message(text: str, products: list) -> dict | None:
    """Smart product matching from customer text — handles variations."""
    t = text.strip().lower()
    
    for p in products:
        if p["name"].lower() in t or t in p["name"].lower():
            return p
    
    for p in products:
        name_words = set(w for w in p["name"].lower().split() if len(w) > 2)
        text_words = set(w for w in t.split() if len(w) > 2)
        if name_words & text_words:
            return p
    
    for ordinal, num in [("pertama", 1), ("kedua", 2), ("ketiga", 3), ("keempat", 4), ("kelima", 5),
                          ("nomor 1", 1), ("nomor 2", 2), ("nomor 3", 3), ("nomor 4", 4), ("nomor 5", 5),
                          ("no 1", 1), ("no 2", 2), ("no 3", 3)]:
        if ordinal in t and num <= len(products):
            return products[num - 1]
    
    return None


def _detect_order_attempt(text: str, products: list) -> tuple[bool, dict | None]:
    """Detect if customer is trying to order and extract product if mentioned."""
    t = text.strip().lower()
    has_order_intent = any(kw in t for kw in ORDER_INTENT_KEYWORDS)
    if not has_order_intent:
        return False, None
    matched = _extract_product_name_from_message(t, products)
    return True, matched


async def _quick_order_reply(
    product: dict,
    business: Business,
    quantity_text: str = "",
) -> str | None:
    """Generate quick order confirmation if product was clearly specified."""
    if not product:
        return None
    
    qty = 1
    if quantity_text:
        for word in quantity_text.split():
            if word.isdigit():
                qty = int(word)
                break
    
    price_fmt = f"{product['price']:,.0f}".replace(",", ".")
    unit = product.get("unit", "pcs")
    total = product['price'] * qty
    total_fmt = f"{total:,.0f}".replace(",", ".")
    
    return (
        f"✅ Pesanan Anda:\n"
        f"{qty}x {product['name']} @ Rp {price_fmt} / {unit}\n\n"
        f"💰 Total: Rp {total_fmt}\n\n"
        f"Untuk melanjutkan, saya perlu:\n"
        f"1️⃣ Alamat pengiriman\n"
        f"2️⃣ Nama lengkap\n"
        f"3️⃣ Nomor telepon\n\n"
        f"Siap melanjutkan? 😊"
    )


def _is_greeting(t: str) -> bool:
    if t in GREETING_WORDS:
        return True
    if len(t.split()) <= 3:
        first_word = t.split()[0] if t.split() else ""
        if first_word in GREETING_WORDS:
            return True
    return False


def _personalized_greeting(business: Business, conversation: Conversation, cd: dict) -> str:
    state = conversation.state
    if state == ConversationState.PACKAGE_SELECTED and cd.get("package_name"):
        return (
            f"Halo lagi! 😊 Selamat datang kembali di {business.name}.\n"
            f"Mau lanjut daftar paket {cd['package_name']}, atau ada yang ingin ditanyakan?"
        )
    if state in (
        ConversationState.REGISTRANT_INFO,
        ConversationState.DOCUMENT_COLLECTION,
        ConversationState.DP_PENDING,
        ConversationState.DP_SCREENSHOT_RECEIVED,
    ) and cd.get("package_name"):
        return (
            f"Halo! 😊 Pendaftaran Anda untuk {cd['package_name']} masih kami proses.\n"
            f"Ada yang bisa dibantu lagi?"
        )
    return (
        f"Hai! 👋 Selamat datang di {business.name}.\n"
        f"Ada yang bisa kami bantu hari ini? 😊"
    )


def _format_price_line(p: dict, promo: dict | None) -> str:
    if promo:
        discounted = max(p["price"] - promo["discount_amount"], 0)
        return (
            f"Harga normal: Rp {p['price']:,.0f}\n"
            f"🔥 HARGA PROMO: Rp {discounted:,.0f}!"
        )
    return f"Harga: Rp {p['price']:,.0f} / {p.get('unit', 'pcs')}"


def _find_product_in_text(query: str, products: list) -> dict | None:
    query = query.strip().lower()
    if not query:
        return None
    for p in products:
        name_lower = p["name"].lower()
        if name_lower in query or query in name_lower:
            return p
    query_words = set(query.split())
    best, best_score = None, 0
    for p in products:
        name_words = set(p["name"].lower().split())
        score = len(query_words & name_words)
        if score > best_score:
            best, best_score = p, score
    return best if best_score > 0 else None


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


# ── Product / package loader ───────────────────────────────────────────────────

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


async def _load_travel_packages(db: AsyncSession, business_id: uuid.UUID) -> list:
    res = await db.execute(
        select(Product)
        .where(Product.business_id == business_id, Product.is_active == True)
        .options(selectinload(Product.variants))
    )
    packages = []
    for p in res.scalars().all():
        quota = p.quota_remaining if p.quota_remaining is not None else p.stock
        departure_str = None
        if p.departure_date:
            try:
                departure_str = p.departure_date.strftime("%d %B %Y")
            except Exception:
                departure_str = str(p.departure_date)
        return_str = None
        if p.return_date:
            try:
                return_str = p.return_date.strftime("%d %B %Y")
            except Exception:
                return_str = str(p.return_date)
        packages.append({
            "id":                   str(p.id),
            "name":                 p.name,
            "price":                float(p.price),
            "stock":                p.stock,
            "unit":                 p.unit or "pax",
            "description":          p.description,
            "image_url":            p.image_url,
            "departure_date":       departure_str,
            "return_date":          return_str,
            "departure_city":       p.departure_city,
            "destination":          p.destination,
            "duration_days":        p.duration_days,
            "hotel_makkah":         p.hotel_makkah,
            "hotel_makkah_rating":  p.hotel_makkah_rating,
            "hotel_madinah":        p.hotel_madinah,
            "hotel_madinah_rating": p.hotel_madinah_rating,
            "airline":              p.airline,
            "quota_total":          p.quota_total,
            "quota_remaining":      quota,
            "dp_minimum":           float(p.dp_minimum) if p.dp_minimum else None,
            "variants": [
                {"name": v.name, "stock": v.stock, "image_url": v.image_url}
                for v in p.variants if v.is_active
            ],
        })
    return packages


# ── [COMMANDE:] tag parser ─────────────────────────────────────────────────────

def _parse_commande_tag(ai_reply: str) -> dict | None:
    match = re.search(r"\[COMMANDE:\s*(.+?)\]", ai_reply, re.IGNORECASE | re.DOTALL)
    if not match:
        return None

    raw = match.group(1)
    fields: dict[str, str] = {}
    for part in raw.split("|"):
        part = part.strip()
        if "=" in part:
            k, _, v = part.partition("=")
            fields[k.strip().lower()] = v.strip()

    product_name = fields.get("produit") or fields.get("produk") or ""
    if not product_name:
        logger.warning(f"[COMMANDE:] tag found but produit= is empty. Raw: '{raw[:120]}'")
        return None

    qty_str = fields.get("qte", "1")
    try:
        qty = int(qty_str) if qty_str else 1
    except ValueError:
        qty = 1

    total_raw = re.sub(r"[^\d.]", "", fields.get("total", "0"))
    try:
        total = float(total_raw) if total_raw else 0.0
    except ValueError:
        total = 0.0

    parsed = {
        "product_name":     product_name,
        "quantity":         qty,
        "color":            fields.get("couleur") or None,
        "size":             fields.get("taille") or None,
        "customer_name":    fields.get("nom") or None,
        "delivery_address": fields.get("adresse") or None,
        "customer_tel":     fields.get("tel") or None,
        "payment_method":   fields.get("paiement") or None,
        "tanggal":          fields.get("tanggal") or None,
        "total":            total,
    }
    return parsed


def _parse_scheduled_at(tanggal_str: str | None) -> datetime | None:
    if not tanggal_str:
        return None

    BULAN = {
        "januari": 1, "februari": 2, "maret": 3, "april": 4,
        "mei": 5, "juni": 6, "juli": 7, "agustus": 8,
        "september": 9, "oktober": 10, "november": 11, "desember": 12,
    }
    HARI_MAP = {
        "senin": 0, "selasa": 1, "rabu": 2, "kamis": 3,
        "jumat": 4, "sabtu": 5, "minggu": 6,
    }

    s = tanggal_str.strip().lower()
    now = get_now_naive()

    def _extract_time(text: str) -> tuple[int | None, int | None]:
        m = re.search(r"(?:jam|pukul|pkl\.?|at)?\s*(\d{1,2})[:\.](\d{2})", text)
        if m:
            return int(m.group(1)), int(m.group(2))
        m = re.search(r"(?:jam|pukul|pkl\.?)\s*(\d{1,2})(?!\d|[:.])", text)
        if m:
            return int(m.group(1)), 0
        return None, None

    def _apply_time(base: datetime, hour: int | None, minute: int | None) -> datetime:
        if hour is not None:
            return base.replace(hour=hour, minute=minute or 0, second=0, microsecond=0)
        return base.replace(hour=0, minute=0, second=0, microsecond=0)

    h, m_min = _extract_time(s)

    # NEW — parse "20 july jam 13 siang", "5 feb jam 14.00", "20 januari"
    BULAN_ALIASES = {
        **BULAN,
        "jan": 1, "january": 1, "feb": 2, "february": 2, "mar": 3, "march": 3,
        "apr": 4, "april": 4, "may": 5, "jun": 6, "june": 6,
        "jul": 7, "july": 7, "aug": 8, "august": 8, "sep": 9, "sept": 9, "september": 9,
        "oct": 10, "october": 10, "nov": 11, "november": 11, "dec": 12, "december": 12,
    }
    date_match = re.search(r"(\d{1,2})\s+([a-zA-Z]+)(?:\s+(\d{4}))?", s)
    if date_match:
        day_num = int(date_match.group(1))
        month_name = date_match.group(2).lower()
        month_num = BULAN_ALIASES.get(month_name)
        if month_num and 1 <= day_num <= 31:
            year = int(date_match.group(3)) if date_match.group(3) else now.year
            try:
                candidate = datetime(year, month_num, day_num)
                # if that date already passed this year and no year was given, assume next year
                if not date_match.group(3) and candidate.date() < now.date():
                    candidate = candidate.replace(year=year + 1)
                return _apply_time(candidate, h, m_min)
            except ValueError:
                pass


    if re.match(r"^(hari ini|today)", s):
        return _apply_time(now, h, m_min)
    if re.match(r"^(besok|tomorrow)", s):
        return _apply_time(now + timedelta(days=1), h, m_min)
    if re.match(r"^(lusa|day after tomorrow)", s):
        return _apply_time(now + timedelta(days=2), h, m_min)

    for hari_name, hari_idx in HARI_MAP.items():
        if hari_name in s and "depan" in s:
            days_ahead = (hari_idx - now.weekday() + 7) % 7
            if days_ahead == 0:
                days_ahead = 7
            return _apply_time(now + timedelta(days=days_ahead), h, m_min)

    for fmt in (
        "%Y-%m-%dT%H:%M:%S", "%Y-%m-%dT%H:%M",
        "%Y-%m-%d %H:%M:%S", "%Y-%m-%d %H:%M", "%Y-%m-%d",
        "%d/%m/%Y %H:%M", "%d/%m/%Y",
        "%d-%m-%Y %H:%M", "%d-%m-%Y",
    ):
        try:
            return datetime.strptime(tanggal_str.strip(), fmt)
        except ValueError:
            continue

    logger.warning(f"Could not parse scheduled_at from: '{tanggal_str}'")
    return None


# ── Appointment creator ────────────────────────────────────────────────────────

async def _maybe_create_appointment(
    db: AsyncSession,
    conversation: Conversation,
    customer: Customer,
    parsed: dict,
) -> bool:
    address_lower = (parsed.get("delivery_address") or "").lower().strip()
    if address_lower == "kunjungan":
        appt_type = AppointmentType.WALK_IN
    else:
        appt_type = AppointmentType.WHATSAPP

    existing_r = await db.execute(
        select(Appointment)
        .where(Appointment.conversation_id == conversation.id)
        .order_by(Appointment.created_at.desc()).limit(1)
    )
    existing = existing_r.scalars().first()
    if existing and existing.status.value != "cancelled":
        age_seconds = (get_now_naive() - existing.created_at).total_seconds()
        same_service = (
            existing.service_name.lower().strip()
            == (parsed.get("product_name") or "").lower().strip()
        )
        same_type = existing.appointment_type == appt_type
        if age_seconds < 300 and same_service and same_type:
            logger.info(
                f"True duplicate blocked: '{existing.service_name}' "
                f"type={appt_type.value} booked {age_seconds:.0f}s ago in conv {conversation.id}"
            )
            return False

    try:
        cd = json.loads(conversation.collected_data or "{}")
    except Exception:
        cd = {}

    customer_name = parsed.get("customer_name") or ""
    if not customer_name.strip():
        customer_name = cd.get("registrant_name") or (customer.display_name or "")
        if customer_name:
            logger.info(f"customer_name fallback from collected_data: '{customer_name}'")

    raw_tel = parsed.get("customer_tel") or ""
    if not raw_tel or raw_tel.upper() == "WHATSAPP":
        if cd.get("registrant_phone") and cd["registrant_phone"].upper() != "WHATSAPP":
            phone = cd["registrant_phone"].split("@")[0]
        else:
            phone = customer.whatsapp_phone.split("@")[0]
    else:
        phone = raw_tel.split("@")[0]

    paiement_raw = (parsed.get("payment_method") or "").lower().strip()
    is_cod  = paiement_raw == "cod"
    is_free = paiement_raw == "free" or parsed.get("total", 0) == 0

    if is_free:
        pay_status = PaymentStatus.FREE
    elif is_cod:
        pay_status = PaymentStatus.COD
    else:
        pay_status = PaymentStatus.PENDING

    payment_amount = Decimal(str(parsed.get("total", 0))) if parsed.get("total") else None
    scheduled_at   = _parse_scheduled_at(parsed.get("tanggal"))

    notes_parts = ["Via WhatsApp."]
    if parsed.get("tanggal"):
        notes_parts.append(f"Tanggal diminta: {parsed['tanggal']}.")
    if paiement_raw:
        notes_parts.append(f"Pembayaran: {paiement_raw}.")
    if scheduled_at and scheduled_at.hour == 0 and scheduled_at.minute == 0:
        notes_parts.append("CATATAN: Jam belum dikonfirmasi oleh pelanggan.")
    notes = " ".join(notes_parts)

    appointment = Appointment(
        id=uuid.uuid4(),
        business_id=conversation.business_id,
        customer_id=customer.id,
        conversation_id=conversation.id,
        appointment_type=appt_type,
        service_name=parsed.get("product_name", ""),
        customer_name=customer_name,
        customer_phone=phone,
        scheduled_at=scheduled_at,
        notes=notes,
        status=AppointmentStatus.PENDING,
        payment_method=paiement_raw or None,
        payment_status=pay_status,
        payment_amount=payment_amount,
        price=f"Rp {int(parsed.get('total', 0)):,}" if parsed.get("total") else None,
        created_at=get_now_naive(),
    )
    db.add(appointment)
    await db.flush()
    logger.info(
        f"✅ Appointment flushed: '{customer_name}' — "
        f"{parsed.get('product_name')} | type={appt_type.value} | "
        f"scheduled={scheduled_at} | phone={phone} | "
        f"payment={pay_status.value} | amount={payment_amount} | conv={conversation.id}"
    )
    return True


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

    address_lower = (parsed.get("delivery_address") or "").lower().strip()
    if address_lower in APPOINTMENT_KEYWORDS:
        logger.info(f"→ Routing to appointment (adresse='{address_lower}')")
        await _maybe_create_appointment(db, conversation, customer, parsed)
        return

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
        (
            p for p in products_data
            if p["name"].lower() in product_name_lower
            or product_name_lower in p["name"].lower()
        ),
        {"id": "", "name": parsed["product_name"], "price": parsed["total"]},
    )

    raw_tel = parsed.get("customer_tel") or ""
    if not raw_tel or raw_tel.upper() == "WHATSAPP":
        phone = customer.whatsapp_phone.split("@")[0]
    else:
        phone = raw_tel.split("@")[0]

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

    # Pick up any screenshot that arrived before this tag fired
    try:
        cd = json.loads(conversation.collected_data or "{}")
    except Exception:
        cd = {}
    pending_screenshot = cd.pop("pending_payment_screenshot_url", None)
    if pending_screenshot:
        conversation.collected_data = json.dumps(cd, ensure_ascii=False)
    await db.flush()

    from app.services.order_service import create_order_from_conversation
    order = await create_order_from_conversation(
        db, conversation,
        payment_screenshot_url=pending_screenshot,
        customer_name=parsed["customer_name"],
        customer_phone=phone,
        delivery_address=parsed["delivery_address"],
        customer_language=LANGUAGE,
    )
    if pending_screenshot:
        logger.info(f"✅ Attached previously-received screenshot to order {order.order_number}")
    logger.info(
        f"✅ Order flushed: {order.order_number} — "
        f"{parsed['product_name']} x{parsed['quantity']} total:{total:.0f}"
    )



async def _create_complaint_from_message(
    db: AsyncSession,
    business: Business,
    conversation: Conversation,
    customer: Customer,
    text: str,
) -> None:
    from app.models.complaint import Complaint, ComplaintType, ComplaintPriority

    complaint = Complaint(
        id=uuid.uuid4(),
        business_id=business.id,
        customer_id=customer.id,
        conversation_id=conversation.id,
        complaint_type=ComplaintType.OTHER,
        subject=text[:255],
        description=text,
        priority=ComplaintPriority.MEDIUM,
        customer_name=customer.display_name,
        customer_phone=customer.whatsapp_phone.split("@")[0] if customer.whatsapp_phone else None,
        created_at=get_now_naive(),
        updated_at=get_now_naive(),
    )
    db.add(complaint)
    await db.flush()
    logger.info(f"[{business.name}] Complaint {complaint.id} auto-created from WhatsApp message")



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
        .where(
            Message.conversation_id == conversation.id,
            Message.direction == MessageDirection.OUTBOUND,
        )
        .order_by(Message.created_at.asc())
    )
    for msg in r.scalars().all():
        if msg.content and "[COMMANDE:" in msg.content:
            logger.info(f"Recovering missed [COMMANDE:] from message {msg.id}")
            await _maybe_create_order(db, conversation, customer, msg.content, products_data)
            return


async def _maybe_recover_appointment_from_history(
    db: AsyncSession,
    conversation: Conversation,
    customer: Customer,
) -> None:
    existing_r = await db.execute(
        select(Appointment)
        .where(Appointment.conversation_id == conversation.id)
        .order_by(Appointment.created_at.desc()).limit(1)
    )
    existing = existing_r.scalars().first()
    if existing:
        return

    r = await db.execute(
        select(Message)
        .where(
            Message.conversation_id == conversation.id,
            Message.direction == MessageDirection.OUTBOUND,
        )
        .order_by(Message.created_at.asc())
    )
    for msg in r.scalars().all():
        if msg.content and "[COMMANDE:" in msg.content:
            parsed = _parse_commande_tag(msg.content)
            if not parsed:
                continue
            address_lower = (parsed.get("delivery_address") or "").lower().strip()
            if address_lower in APPOINTMENT_KEYWORDS:
                logger.info(f"Recovering missed appointment from message {msg.id}")
                await _maybe_create_appointment(db, conversation, customer, parsed)
                return


# ── Document saver (travel: passport / KTP photos) ────────────────────────────

async def _save_customer_document(
    db: AsyncSession,
    business_id: uuid.UUID,
    customer_id: uuid.UUID,
    conversation_id: uuid.UUID,
    file_url: str,
    whatsapp_media_id: str = "",
    document_type_override: str = "other",
) -> None:
    try:
        from app.models.customer_document import CustomerDocument, DocumentType
        try:
            doc_type = DocumentType(document_type_override)
        except ValueError:
            doc_type = DocumentType.OTHER

        doc = CustomerDocument(
            id=uuid.uuid4(),
            business_id=business_id,
            customer_id=customer_id,
            conversation_id=conversation_id,
            document_type=doc_type,
            file_url=file_url,
            whatsapp_media_id=whatsapp_media_id or "",
            is_verified=False,
            created_at=get_now_naive(),
        )
        db.add(doc)
        await db.flush()
        logger.info(f"CustomerDocument saved ({doc_type.value}) for customer {customer_id}")
    except Exception as e:
        logger.error(f"Failed to save customer document: {e}")


# ── Travel funnel: SIMPLIFIED with typed service ────────────────────────────────

async def _extract_and_save_travel_data(
    db: AsyncSession,
    conversation: Conversation,
    customer: Customer,
    ai_reply: str,
    user_text: str,
    products_data: list,
) -> None:
    """
    SIMPLIFIED: Use travel_funnel_service for cleaner state management.
    Replaces 150+ lines of manual JSON dict manipulation.
    """
    from app.services import travel_funnel_service
    await travel_funnel_service.process_user_input(
        db=db,
        conversation=conversation,
        customer=customer,
        ai_reply=ai_reply,
        user_text=user_text,
        products_data=products_data,
    )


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


async def _get_promotion_context(db, business, customer, products_data) -> dict | None:
    product_ids = [uuid.UUID(p["id"]) for p in products_data if p["id"]]
    promo = await _get_active_promotion_for_customer(db, business.id, customer.id, product_ids)
    is_expired = False
    if not promo:
        promo = await _get_expired_promotion_for_customer(db, business.id, customer.id, product_ids)
        if promo:
            is_expired = True
    if not promo:
        return None
    pp = next((p for p in products_data if uuid.UUID(p["id"]) == promo.product_id), None)
    if not pp:
        return None
    discounted = max(pp["price"] - float(promo.discount_amount or 0), 0)
    return {
        "product_name":     pp["name"],
        "original_price":   pp["price"],
        "discount_amount":  float(promo.discount_amount or 0),
        "discounted_price": discounted,
        "expires_at": promo.expires_at.strftime("%d/%m/%Y %H:%M") if promo.expires_at else None,
        "is_expired": is_expired,
    }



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


async def _get_active_promotion_for_product(db, business_id, product_id) -> dict | None:
    from app.models.promotion import Promotion, PromotionStatus
    now = get_now_naive()
    result = await db.execute(
        select(Promotion).where(
            Promotion.business_id == business_id,
            Promotion.status == PromotionStatus.sent,
            Promotion.product_id == uuid.UUID(product_id),
            (Promotion.expires_at == None) | (Promotion.expires_at > now),
        ).order_by(Promotion.sent_at.desc()).limit(1)
    )
    promo = result.scalars().first()
    if not promo:
        return None
    return {
        "discount_amount": float(promo.discount_amount or 0),
        "expires_at": promo.expires_at,
    }



async def _build_payment_context_block(
    db: AsyncSession,
    business: Business,
    conversation: Conversation,
) -> str:
    lines: list[str] = []

    if business.business_type in COMMERCE_TYPES | FNB_TYPES:
        from app.models.order import Order
        r = await db.execute(
            select(Order).where(Order.conversation_id == conversation.id)
            .order_by(Order.created_at.desc()).limit(1)
        )
        order = r.scalars().first()
        if order:
            lines.append(f"- Pesanan #{order.order_number}: status={order.status.value}")
            if order.status.value in ("paid", "processing", "shipped", "delivered"):
                lines.append("  ⚠️ PEMBAYARAN SUDAH DIKONFIRMASI. JANGAN minta pelanggan bayar/transfer lagi.")
            elif order.payment_screenshot_url:
                lines.append("  Bukti transfer sudah dikirim, menunggu verifikasi tim. JANGAN minta bukti lagi.")

    if business.business_type in APPOINTMENT_TYPES:
        r = await db.execute(
            select(Appointment).where(Appointment.conversation_id == conversation.id)
            .order_by(Appointment.created_at.desc()).limit(1)
        )
        appt = r.scalars().first()
        if appt:
            lines.append(f"- Janji '{appt.service_name}': payment_status={appt.payment_status.value}")
            if appt.payment_status.value in ("paid", "cod", "free"):
                lines.append("  ⚠️ PEMBAYARAN SUDAH BERES. JANGAN minta pelanggan bayar/transfer lagi.")
            elif appt.payment_status.value == "screenshot_received":
                lines.append("  Bukti pembayaran sudah dikirim, sedang diverifikasi. JANGAN minta bukti lagi.")

    if not lines:
        return ""
    return "STATUS PEMBAYARAN SAAT INI — JANGAN TANYA ULANG:\n" + "\n".join(lines)

# ── System prompt router ───────────────────────────────────────────────────────

async def _build_system_blocks(
    db: AsyncSession,
    business: Business,
    customer: Customer,
    intent: str,
    is_first_message: bool,
    conversation: Conversation | None = None,
) -> tuple[list[dict], list, object | None]:
    btype = business.business_type
    products_data: list = []
    active_promotion = None
    accept_cod = getattr(business, "accept_cod", False)
    common = dict(
        ai_tone=business.ai_tone or "professional",
        intent=intent,
        is_first_message=is_first_message,
        accept_cod=accept_cod,
    )

    if btype == BusinessType.PRODUCTS_SELLER:
        products_data = await _load_products(db, business.id)
        active_promotion = await _get_promotion_context(db, business, customer, products_data)
        blocks = ai_service.build_product_seller_system_prompt(
            business_name=business.name, products=products_data,
            payment_instructions=business.payment_instructions,
            active_promotion=active_promotion, **common,
        )

    elif btype == BusinessType.FNB:
        products_data = await _load_products(db, business.id)
        active_promotion = await _get_promotion_context(db, business, customer, products_data)
        blocks = ai_service.build_fnb_system_prompt(
            business_name=business.name, products=products_data,
            payment_instructions=business.payment_instructions,
            description=business.description or "", faq=business.faq or "",
            active_promotion=active_promotion, **common,
        )

    elif btype == BusinessType.TRANSPORT:
        products_data = await _load_products(db, business.id)
        active_promotion = await _get_promotion_context(db, business, customer, products_data)
        blocks = ai_service.build_transport_system_prompt(
            business_name=business.name, routes=products_data,
            payment_instructions=business.payment_instructions or "",
            description=business.description or "", faq=business.faq or "",
            active_promotion=active_promotion, **common,
        )

    elif btype == BusinessType.HEALTH:
        products_data = await _load_products(db, business.id)
        active_promotion = await _get_promotion_context(db, business, customer, products_data)
        blocks = ai_service.build_health_system_prompt(
            business_name=business.name, services=products_data,
            payment_instructions=business.payment_instructions or "",
            description=business.description or "", faq=business.faq or "",
            active_promotion=active_promotion, **common,
        )

    elif btype == BusinessType.EDUCATION:
        products_data = await _load_products(db, business.id)
        active_promotion = await _get_promotion_context(db, business, customer, products_data)
        blocks = ai_service.build_education_system_prompt(
            business_name=business.name, courses=products_data,
            payment_instructions=business.payment_instructions or "",
            description=business.description or "", faq=business.faq or "",
            active_promotion=active_promotion, **common,
        )

    elif btype == BusinessType.REAL_ESTATE:
        products_data = await _load_products(db, business.id)
        active_promotion = await _get_promotion_context(db, business, customer, products_data)
        blocks = ai_service.build_real_estate_system_prompt(
            business_name=business.name, listings=products_data,
            payment_instructions=business.payment_instructions or "",
            description=business.description or "", faq=business.faq or "",
            active_promotion=active_promotion, **common,
        )

    elif btype == BusinessType.EVENTS:
        products_data = await _load_products(db, business.id)
        active_promotion = await _get_promotion_context(db, business, customer, products_data)
        blocks = ai_service.build_events_system_prompt(
            business_name=business.name, services=products_data,
            payment_instructions=business.payment_instructions or "",
            description=business.description or "", faq=business.faq or "",
            active_promotion=active_promotion, **common,
        )
    elif btype == BusinessType.TRAVEL_PACKAGES:
        products_data = await _load_travel_packages(db, business.id)
        try:
            cd = json.loads(conversation.collected_data or "{}") if conversation else {}
        except Exception:
            cd = {}
        office_hours    = getattr(business, "office_hours", "") or ""
        office_location = getattr(business, "office_location", "") or ""
        blocks = ai_service.build_travel_system_prompt(
            business_name=business.name,
            packages=products_data,
            payment_instructions=business.payment_instructions or "",
            description=business.description or "",
            faq=business.faq or "",
            collected_data=cd,
            office_hours=office_hours,
            office_location=office_location,
            **common,
        )

    elif btype == BusinessType.SERVICE_INFORMATION:
        products_data = await _load_products(db, business.id)
        blocks = ai_service.build_service_information_system_prompt(
            business_name=business.name, services=products_data,
            payment_instructions=business.payment_instructions or "",
            description=business.description or "", faq=business.faq or "", **common,
        )

    else:
        blocks = ai_service.build_information_business_system_prompt(
            business_name=business.name,
            description=business.description or "", faq=business.faq or "", **common,
        )

    if conversation is not None:
        payment_ctx = await _build_payment_context_block(db, business, conversation)
        if payment_ctx:
            blocks.append({"type": "text", "text": payment_ctx})

    return blocks, products_data, active_promotion


# ── Photo helpers ──────────────────────────────────────────────────────────────

def _build_photo_caption(product: dict) -> str:
    price_fmt = f"{product['price']:,.0f}".replace(",", ".")
    unit  = product.get("unit", "pax")
    stock = product.get("quota_remaining") or product.get("stock", 0)
    desc  = product.get("description") or ""

    caption = f"📸 {product['name']}\n"
    if desc:
        caption += f"{desc}\n"
    caption += f"Harga: Rp {price_fmt} / {unit}\n"

    if product.get("duration_days"):
        caption += f"Durasi: {product['duration_days']} hari\n"
    if product.get("departure_date"):
        caption += f"Berangkat: {product['departure_date']}\n"
    if product.get("hotel_makkah"):
        caption += f"Hotel Makkah: {product['hotel_makkah']}\n"
    if product.get("hotel_madinah"):
        caption += f"Hotel Madinah: {product['hotel_madinah']}\n"
    if product.get("airline"):
        caption += f"Maskapai: {product['airline']}\n"
    if product.get("dp_minimum"):
        caption += f"DP mulai: Rp {product['dp_minimum']:,.0f}\n"

    if not any(k in product for k in ("duration_days", "departure_date")):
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
                json={
                    "number": to, "mediatype": "image", "mimetype": "image/jpeg",
                    "media": image_url, "caption": caption,
                },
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


# ═════════════════════════════════════════════════════════════════════════════
# ENHANCED LOCAL FAST-REPLY LAYER (MAIN FUNCTION)
# ═════════════════════════════════════════════════════════════════════════════

_OFFTOPIC_PATTERNS = {
    "cuaca", "berita", "politik", "resep masakan", "cerita lucu",
    "siapa presiden", "1+1", "cintai aku", "nyanyikan lagu",
    "tebak-tebakan", "horoskop", "zodiak",
}

def _is_business_relevant(text: str, business: Business) -> bool:
    t = text.strip().lower()
    if len(t) < 2:
        return False
    # Only block if it clearly matches known off-topic small talk.
    # Default is to treat the message as relevant — a business's own
    # vocabulary can never be fully predicted by a fixed keyword list.
    if any(p in t for p in _OFFTOPIC_PATTERNS):
        return False
    return True


async def _try_local_reply(
    db: AsyncSession,
    business: Business,
    conversation: Conversation,
    customer: Customer,
    text: str,
) -> str | None:
    """
    ENHANCED LOCAL FAST-REPLY LAYER with:
    - Order intent detection + product matching
    - Smart product selection (ordinal, partial name)
    - Extended FAQ matching with synonyms
    - Complaint detection (route to create_complaint)
    - Better stock/availability checking
    - Quantity extraction
    
    Returns: reply text or None (fallback to AI)
    """
    t = text.strip().lower()
    if not t:
        return None

    try:
        cd = json.loads(conversation.collected_data or "{}")
    except Exception:
        cd = {}

    mid_funnel = conversation.state not in (
        ConversationState.BROWSING, ConversationState.COMPLETED
    )

    # ── 1. Greetings ──────────────────────────────────────────────────────
    if _is_greeting(t):
        return _personalized_greeting(business, conversation, cd)

    # ── 2. Enhanced FAQ matching with synonyms ──────────────────────────
    if business.faq:
        try:
            products = await _load_products(db, business.id) if business.business_type in COMMERCE_TYPES | FNB_TYPES else []
            matched_product = _extract_product_name_from_message(t, products)
            if matched_product:
                faq_answer = _match_faq_extended(t, business.faq, product_name=matched_product["name"])
                if faq_answer:
                    return faq_answer
        except Exception:
            pass
        
        faq_answer = _match_faq_extended(t, business.faq)
        if faq_answer:
            return faq_answer

    # ── 3. Office hours / location ────────────────────────────────────────
    if any(k in t for k in LOCATION_KEYWORDS):
        office_hours    = getattr(business, "office_hours", "") or ""
        office_location = getattr(business, "office_location", "") or ""
        if office_hours or office_location:
            parts = []
            if office_hours:
                parts.append(f"🕐 Jam buka: {office_hours}")
            if office_location:
                parts.append(f"📍 Alamat: {office_location}")
            return "\n".join(parts)
        return None

    # ── 4. Payment / COD ───────────────────────────────────────────────────
    if any(k in t for k in PAYMENT_KEYWORDS):
        pay_info = business.payment_instructions or "Transfer bank dan dompet digital."
        if business.business_type in TRAVEL_TYPES:
            return f"Info pembayaran:\n{pay_info}"
        cod_line = "✅ COD tersedia." if business.accept_cod else "❌ Tidak tersedia COD, transfer saja ya."
        return f"Info pembayaran:\n{pay_info}\n{cod_line}"

    # ── 5. Business description ────────────────────────────────────────
    if any(k in t for k in ABOUT_KEYWORDS):
        if business.description:
            return f"{business.name}:\n{business.description}"
        return None

   # ── 6. COMPLAINT DETECTION ─────────────────────────────────────────
    if any(kw in t for kw in COMPLAINT_KEYWORDS) and not mid_funnel:
        await _create_complaint_from_message(db, business, conversation, customer, text)
        return (
            f"Kami mohon maaf mendengar ada masalah 😔\n"
            f"Tim kami siap membantu menyelesaikan keluhan Anda.\n\n"
            f"Bisa jelaskan lebih detail apa yang bermasalah?"
        )

    # ── 7. Only proceed if NOT mid-funnel ──────────────────────────────
    if mid_funnel:
        return None

    # ── 8. Catalogue request ───────────────────────────────────────────
    if any(k in t for k in CATALOGUE_KEYWORDS):
        if business.business_type in TRAVEL_TYPES:
            products = await _load_travel_packages(db, business.id)
        else:
            products = await _load_products(db, business.id)
        if products:
            label = "Paket" if business.business_type in TRAVEL_TYPES else "Produk"
            lines = [f"📋 {label} {business.name}:\n"]
            for i, p in enumerate(products[:10], 1):
                lines.append(f"{i}. {p['name']} — Rp {p['price']:,.0f}")
            lines.append("\nKetik nama atau nomor paket/produk untuk info lengkap ya 😊")
            return "\n".join(lines)
        return None

    # ── 9. ORDER INTENT DETECTION + PRODUCT MATCHING ────────────────────
    if business.business_type in COMMERCE_TYPES | FNB_TYPES:
        products = await _load_products(db, business.id)
        is_ordering, matched_product = _detect_order_attempt(t, products)
        
        if is_ordering:
            if matched_product:
                qty_match = re.search(r"(\d+)\s*x", t)
                qty_text = f"{qty_match.group(1)}" if qty_match else ""
                return await _quick_order_reply(matched_product, business, qty_text)
            else:
                return (
                    f"Bagus! 😊 Produk mana yang ingin Anda pesan?\n\n"
                    f"Pilihan:\n"
                    + "\n".join([f"{i}. {p['name']} (Rp {p['price']:,.0f})" 
                                for i, p in enumerate(products[:8], 1)])
                    + f"\n\nKetik nomor atau nama produknya ya."
                )

    # ── 10. Stock / availability check ──────────────────────────────────
    if any(k in t for k in STOCK_KEYWORDS):
        if business.business_type in TRAVEL_TYPES:
            products = await _load_travel_packages(db, business.id)
        else:
            products = await _load_products(db, business.id)
        
        matched = _extract_product_name_from_message(t, products)
        if matched:
            if business.business_type in TRAVEL_TYPES:
                quota = matched.get("quota_remaining")
                if quota is None:
                    return None
                if quota == 0:
                    return f"Mohon maaf, kuota {matched['name']} sudah PENUH. Mau lihat paket lain?"
                return f"{matched['name']}: tersisa {quota} seat. Mau langsung daftar? 😊"
            else:
                stock = matched.get("stock", 0)
                if stock <= 0:
                    return f"Mohon maaf, {matched['name']} sedang stok habis. Mau lihat produk lain?"
                return f"{matched['name']}: {stock} {matched.get('unit','pcs')} tersedia. Mau pesan? 😊"
        return None

    # ── 11. Specific price inquiry ──────────────────────────────────────
    PRICE_PATTERNS = [
        r"^harga\s+(.+?)[\?\.]?$",
        r"^(.+?)\s+berapa[\?\.]?$",
        r"^berapa\s+harga\s+(.+?)[\?\.]?$",
        r"^berapa(?:an)?\s+(.+?)[\?\.]?$",
    ]
    for pattern in PRICE_PATTERNS:
        m = re.search(pattern, t)
        if m:
            query = m.group(1).strip()
            if len(query) < 2:
                continue
            if business.business_type in TRAVEL_TYPES:
                products = await _load_travel_packages(db, business.id)
            else:
                products = await _load_products(db, business.id)
            matched = _extract_product_name_from_message(query, products)
            if matched:
                promo = None
                if business.business_type == BusinessType.PRODUCTS_SELLER and matched.get("id"):
                    promo = await _get_active_promotion_for_product(db, business.id, matched["id"])
                price_line = _format_price_line(matched, promo)
                if business.business_type in TRAVEL_TYPES:
                    quota = matched.get("quota_remaining")
                    quota_line = f"\nKuota: {quota} seat tersisa" if quota else ""
                    return (
                        f"{matched['name']}\n{price_line}{quota_line}\n"
                        f"Mau lihat detail lengkap paket ini? 😊"
                    )
                stock_info = (
                    f"{matched['stock']} {matched.get('unit','pcs')} tersedia"
                    if matched.get("stock", 0) > 0 else "Stok habis"
                )
                return (
                    f"{matched['name']}\n{price_line}\n"
                    f"Stok: {stock_info}\n"
                    f"Mau langsung pesan? 😊"
                )

    if not _is_business_relevant(text, business):
        return "__NO_REPLY__"
    return None


# ── Image / Document message handler ───────────────────────────────────────────

async def process_image_message(
    db: AsyncSession,
    business: Business,
    conversation: Conversation,
    customer: Customer,
    image_url: str,
    whatsapp_message_id: str,
    media_type: str = "image",
    filename: str = "",
    mimetype: str = "",
) -> None:
    msg_type = MessageType.IMAGE if media_type == "image" else MessageType.DOCUMENT

    inbound_msg = Message(
        id=uuid.uuid4(),
        conversation_id=conversation.id,
        direction=MessageDirection.INBOUND,
        message_type=msg_type,
        content=f"[{media_type}]" + (f" {filename}" if filename else ""),
        media_url=image_url,
        whatsapp_message_id=whatsapp_message_id,
        created_at=get_now_naive(),
    )
    db.add(inbound_msg)
    conversation.last_message_at = get_now_naive()

    history = await load_conversation_history(db, conversation.id)
    system_blocks, products_data, _ = await _build_system_blocks(
        db=db, business=business, customer=customer,
        intent="general", is_first_message=False,
        conversation=conversation,
    )

    vision_reply = None
    try:
        vision_reply = ai_service.analyze_image_message(
            system_blocks=system_blocks,
            conversation_history=history,
            image_url=image_url,
            media_type=media_type,
            filename=filename,
            mimetype=mimetype,
        )
    except Exception as e:
        logger.error(f"Vision analysis failed: {e}")

    if vision_reply:
        classification, clean_reply = ai_service.extract_image_classification(vision_reply)
    else:
        if media_type == "document":
            classification = "dokumen"
            clean_reply = "Dokumennya sudah kami terima ✅ Terima kasih."
        else:
            classification = "lainnya"
            clean_reply = "Gambar Anda telah diterima. Ada yang bisa saya bantu?"

    logger.info(
        f"[{business.name}] {media_type.capitalize()} from {customer.whatsapp_phone} "
        f"classified as: {classification}"
    )

    if classification == "bukti_pembayaran":
        inbound_msg.is_payment_screenshot = True
        await _handle_payment_screenshot(
            db=db, business=business, conversation=conversation,
            customer=customer, image_url=image_url,
            clean_reply=clean_reply,
        )
    elif classification == "dokumen":
        doc_type_guess = "other"
        reply_lower = clean_reply.lower()
        if "paspor" in reply_lower or "passport" in reply_lower:
            doc_type_guess = "passport"
        elif "ktp" in reply_lower:
            doc_type_guess = "ktp"

        if doc_type_guess == "other" and filename:
            fname_lower = filename.lower()
            if "passport" in fname_lower or "paspor" in fname_lower:
                doc_type_guess = "passport"
            elif "ktp" in fname_lower or "id" in fname_lower:
                doc_type_guess = "ktp"

        await _save_customer_document(
            db=db,
            business_id=business.id,
            customer_id=customer.id,
            conversation_id=conversation.id,
            file_url=image_url,
            whatsapp_media_id=whatsapp_message_id,
            document_type_override=doc_type_guess if doc_type_guess != "other" else "other",
        )

        if business.business_type in TRAVEL_TYPES:
            try:
                current = json.loads(conversation.collected_data or "{}")
                docs_received = current.get("docs_received") or []

                if doc_type_guess == "other":
                    if "passport" not in docs_received:
                        doc_type_guess = "passport"
                    elif "ktp" not in docs_received:
                        doc_type_guess = "ktp"
                    else:
                        doc_type_guess = "other"

                if doc_type_guess not in docs_received:
                    docs_received.append(doc_type_guess)

                conversation.collected_data = json.dumps({
                    **current,
                    "docs_received": docs_received
                }, ensure_ascii=False)
                if conversation.state == ConversationState.REGISTRANT_INFO:
                    conversation.state = ConversationState.DOCUMENT_COLLECTION
                    logger.info("State advanced to document_collection via media")
            except Exception as e:
                logger.error(f"Doc tracking update failed: {e}")

        if clean_reply:
            await whatsapp_service.send_text_message(
                phone_number_id=business.evolution_instance_id,
                access_token=settings.EVOLUTION_API_KEY,
                to=customer.whatsapp_phone,
                text=clean_reply,
            )
            inbound_msg = Message(
            id=uuid.uuid4(),
            conversation_id=conversation.id,
            direction=MessageDirection.INBOUND,
            message_type=msg_type,
            content=f"[{media_type}]" + (f" {filename}" if filename else ""),
            media_url=image_url,
            whatsapp_message_id=whatsapp_message_id,
            created_at=get_now_naive(),
        )
        db.add(inbound_msg)
        logger.info(
            f"[{business.name}] Travel document ({doc_type_guess}) saved for "
            f"{customer.whatsapp_phone} via {media_type}"
        )
    else:
        if clean_reply:
            await whatsapp_service.send_text_message(
                phone_number_id=business.evolution_instance_id,
                access_token=settings.EVOLUTION_API_KEY,
                to=customer.whatsapp_phone,
                text=clean_reply,
            )
            db.add(Message(
                id=uuid.uuid4(),
                conversation_id=conversation.id,
                direction=MessageDirection.OUTBOUND,
                message_type=MessageType.TEXT,
                content=clean_reply,
                created_at=get_now_naive(),
            ))
        logger.info(
            f"[{business.name}] Non-payment {media_type} ({classification}) — "
            f"replied with AI response"
        )


async def _handle_payment_screenshot(
    db: AsyncSession,
    business: Business,
    conversation: Conversation,
    customer: Customer,
    image_url: str,
    clean_reply: str,
) -> None:
    confirmation_text: str | None = None

    # A payment screenshot can arrive with the order/appointment already fully
    # collected — vision sees the confirmation is complete and emits a
    # [COMMANDE:] tag right there. Text-message flow already handles this tag,
    # but this image flow never checked for it, so orders/appointments were
    # silently lost (and the raw tag leaked to the customer). Handle it here too.
    if "[COMMANDE:" in clean_reply:
        products_data = await _load_products(db, business.id)
        await _maybe_create_order(
            db=db, conversation=conversation, customer=customer,
            ai_reply=clean_reply, products_data=products_data,
        )
        clean_reply = re.sub(r"\[COMMANDE:[^\]]+\]", "", clean_reply).strip()

    await _save_customer_document(
        db=db,
        business_id=business.id,
        customer_id=customer.id,
        conversation_id=conversation.id,
        file_url=image_url,
        whatsapp_media_id="",
        document_type_override="dp_receipt",
    )

    payment_verify = await verify_payment_screenshot_keywords(
        image_url=image_url,
        expected_amount=None,
    )
    logger.info(
        f"[PAYMENT VERIFY] is_confirmed={payment_verify['is_confirmed']} "
        f"confidence={payment_verify['confidence']} "
        f"keywords={payment_verify['detected_keywords']}"
    )
    auto_confirm = (
        payment_verify["is_confirmed"]
        and payment_verify["confidence"] == "high"
    )

    appt_r = await db.execute(
        select(Appointment)
        .where(
            Appointment.conversation_id == conversation.id,
            Appointment.payment_status == PaymentStatus.PENDING,
        )
        .order_by(Appointment.created_at.desc())
        .limit(1)
    )
    appointment = appt_r.scalars().first()

    if appointment:
        appointment.payment_screenshot_url = image_url
        if auto_confirm:
            appointment.payment_status = PaymentStatus.PAID
            logger.info(
                f"[{business.name}] Payment AUTO-CONFIRMED (high confidence) for "
                f"appointment {appointment.id} ({appointment.service_name})"
            )
        else:
            appointment.payment_status = PaymentStatus.SCREENSHOT_RECEIVED
        await db.flush()
        logger.info(
            f"[{business.name}] Screenshot saved to appointment {appointment.id} "
            f"({appointment.service_name}) — awaiting business confirmation"
        )
        if business.business_type in TRAVEL_TYPES:
            conversation.state = ConversationState.DP_SCREENSHOT_RECEIVED
        confirmation_text = clean_reply or (
            f"Bukti pembayaran untuk {appointment.service_name} telah kami terima! ✅\n"
            f"Alhamdulillah! Tim kami akan memverifikasi dan mengkonfirmasi segera, Insya Allah. 🙏"
        )

    else:
        try:
            cd = json.loads(conversation.collected_data or "{}")
        except Exception:
            cd = {}

        pkg_name = cd.get("package_name")
        if pkg_name and business.business_type in TRAVEL_TYPES:
            raw_tel   = cd.get("registrant_phone") or customer.whatsapp_phone.split("@")[0]
            dp_amount = cd.get("dp_amount") or 0

            new_appt = Appointment(
                id=uuid.uuid4(),
                business_id=business.id,
                customer_id=customer.id,
                conversation_id=conversation.id,
                appointment_type=AppointmentType.WHATSAPP,
                service_name=pkg_name,
                customer_name=cd.get("registrant_name") or "",
                customer_phone=raw_tel.split("@")[0],
                scheduled_at=None,
                notes="Via WhatsApp. Bukti DP diterima sebelum tag konfirmasi.",
                status=AppointmentStatus.PENDING,
                payment_method="transfer",
                payment_status=PaymentStatus.PAID if auto_confirm else PaymentStatus.SCREENSHOT_RECEIVED,
                payment_amount=Decimal(str(dp_amount)) if dp_amount else None,
                payment_screenshot_url=image_url,
                price=f"Rp {int(dp_amount):,}" if dp_amount else None,
                created_at=get_now_naive(),
            )
            db.add(new_appt)
            await db.flush()

            conversation.collected_data = json.dumps({
                **cd,
                "dp_confirmed": auto_confirm
            }, ensure_ascii=False)
            conversation.state = ConversationState.DP_SCREENSHOT_RECEIVED

            logger.info(
                f"[{business.name}] DP screenshot → auto-created appointment for "
                f"'{pkg_name}' customer={cd.get('registrant_name')} conv={conversation.id}"
            )
            confirmation_text = clean_reply or (
                f"Bukti DP untuk {pkg_name} sudah kami terima! ✅\n"
                f"Alhamdulillah! Tim kami akan verifikasi segera ya, Insya Allah. 🙏"
            )
        else:
            from app.models.order import Order, OrderStatus as OrdStatus
            order_r = await db.execute(
                select(Order)
                .where(
                    Order.conversation_id == conversation.id,
                    Order.status == OrdStatus.PENDING_PAYMENT,
                )
                .order_by(Order.created_at.desc())
                .limit(1)
            )
            order = order_r.scalars().first()

            if order:
                order.payment_screenshot_url = image_url
                await db.flush()
                logger.info(f"[{business.name}] Screenshot saved to order {order.order_number}")
                confirmation_text = clean_reply or (
                    f"Bukti transfer untuk pesanan #{order.order_number} telah kami terima! ✅\n"
                    f"Tim kami akan memverifikasi dan memproses pesanan Anda segera, Insya Allah. 🙏"
                )
            else:
                # No order exists yet. Try to recover it directly from message
                # history first (in case the AI fired the tag earlier but it
                # wasn't caught), then fall back to a manual-review complaint
                # so nothing gets silently lost.
                if business.business_type in COMMERCE_TYPES | FNB_TYPES:
                    products_data = await _load_products(db, business.id)
                    await _maybe_recover_order_from_history(
                        db=db, conversation=conversation, customer=customer,
                        products_data=products_data,
                    )
                    order_r2 = await db.execute(
                        select(Order)
                        .where(Order.conversation_id == conversation.id)
                        .order_by(Order.created_at.desc()).limit(1)
                    )
                    order = order_r2.scalars().first()

                if order:
                    order.payment_screenshot_url = image_url
                    await db.flush()
                    confirmation_text = clean_reply or (
                        f"Bukti transfer untuk pesanan #{order.order_number} telah kami terima! ✅\n"
                        f"Tim kami akan memverifikasi dan memproses pesanan Anda segera, Insya Allah. 🙏"
                    )
                else:
                    # Still nothing — flag for manual follow-up instead of
                    # silently stashing it with no guarantee of recovery.
                    from app.models.complaint import Complaint, ComplaintType, ComplaintPriority
                    db.add(Complaint(
                        id=uuid.uuid4(),
                        business_id=business.id,
                        customer_id=customer.id,
                        conversation_id=conversation.id,
                        complaint_type=ComplaintType.OTHER,
                        subject="Bukti pembayaran tanpa pesanan terkait",
                        description=(
                            f"Pelanggan mengirim bukti transfer tapi tidak ada order "
                            f"tercatat di percakapan ini. URL bukti: {image_url}"
                        ),
                        priority=ComplaintPriority.HIGH,
                        customer_name=customer.display_name,
                        customer_phone=customer.whatsapp_phone.split("@")[0] if customer.whatsapp_phone else None,
                        created_at=get_now_naive(),
                        updated_at=get_now_naive(),
                    ))
                    try:
                        cd = json.loads(conversation.collected_data or "{}")
                    except Exception:
                        cd = {}
                    cd["pending_payment_screenshot_url"] = image_url
                    conversation.collected_data = json.dumps(cd, ensure_ascii=False)
                    await db.flush()
                    logger.warning(
                        f"[{business.name}] Screenshot with NO recoverable order — "
                        f"flagged as complaint for conv {conversation.id}"
                    )
                    confirmation_text = clean_reply or (
                        "Bukti transfer Anda sudah kami terima! ✅ "
                        "Akan segera kami proses bersama pesanan Anda. 🙏"
                    )

    if confirmation_text:
        await whatsapp_service.send_text_message(
            phone_number_id=business.evolution_instance_id,
            access_token=settings.EVOLUTION_API_KEY,
            to=customer.whatsapp_phone,
            text=confirmation_text,
        )
        db.add(Message(
            id=uuid.uuid4(),
            conversation_id=conversation.id,
            direction=MessageDirection.OUTBOUND,
            message_type=MessageType.TEXT,
            content=confirmation_text,
            created_at=get_now_naive(),
        ))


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


# ═════════════════════════════════════════════════════════════════════════════
# MAIN MESSAGE PROCESSING PIPELINE
# ═════════════════════════════════════════════════════════════════════════════

async def process_text_message(
    db: AsyncSession,
    business: Business,
    conversation: Conversation,
    customer: Customer,
    text: str,
    whatsapp_message_id: str,
    background_tasks: BackgroundTasks | None = None,
) -> None:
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

    # ── LOCAL FAST-REPLY — try before calling Claude ────────────────────────
    quick_reply = await _try_local_reply(db, business, conversation, customer, text)
    if quick_reply == "__NO_REPLY__":
        logger.info(f"[{business.name}] Off-topic — ignored, no reply sent — '{text[:60]}'")
        return
    if quick_reply:
        await whatsapp_service.send_text_message(
            phone_number_id=business.evolution_instance_id,
            access_token=settings.EVOLUTION_API_KEY,
            to=customer.whatsapp_phone,
            text=quick_reply,
        )
        db.add(Message(
            id=uuid.uuid4(), conversation_id=conversation.id,
            direction=MessageDirection.OUTBOUND, message_type=MessageType.TEXT,
            content=quick_reply, created_at=get_now_naive(),
        ))
        logger.info(f"[{business.name}] ⚡ Local fast-reply sent (no AI call) — '{quick_reply[:60]}'")
        return

    # ── FRUSTRATION CHECK (keyword scan, ~0ms, runs on every message) ──────
    unanswered = await count_unanswered_questions(db, conversation.id)
    is_frustrated, frustration_reason, frustration_score = _check_frustration_keywords(
        text, str(conversation.id), unanswered_count=unanswered
    )
    if is_frustrated and conversation.ai_enabled:
        payload = build_escalation_payload(
            business=business,
            conversation=conversation,
            customer=customer,
            recent_messages=await load_conversation_history(db, conversation.id),
            keyword_reason=frustration_reason,
            frustration_score=frustration_score,
        )
        if background_tasks is not None:
            background_tasks.add_task(analyse_frustration_background, payload)
        else:
            import asyncio
            asyncio.create_task(analyse_frustration_background(payload))
        logger.warning(
            f"[{business.name}] Escalation queued for conv {conversation.id} "
            f"score={frustration_score} reason={frustration_reason}"
        )

    intent = detect_intent(text)
    logger.info(f"Text intent={intent} | '{text[:60]}'")

    # ── Summary-aware history load ────────────────────────────────────
    history = await load_conversation_history_with_summary(db, conversation)
    is_first_message = len(history) == 0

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
        conversation=conversation,
    )

    raw_reply = ai_service.get_ai_reply(
        system_blocks=system_blocks,
        conversation_history=history,
        new_message=text,
    )

    has_commande = "[COMMANDE:" in raw_reply
    has_produit  = "[PRODUIT:"  in raw_reply
    logger.info(f"has_commande={has_commande} has_produit={has_produit} | '{raw_reply[:300]}'")

    ai_reply = re.sub(r"\[COMMANDE:[^\]]+\]", "", ai_service.clean_product_tag(raw_reply)).strip()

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
    elif business.business_type in APPOINTMENT_TYPES:
        await _maybe_recover_appointment_from_history(
            db=db, conversation=conversation, customer=customer,
        )

    if business.business_type in TRAVEL_TYPES:
        await _extract_and_save_travel_data(
            db=db,
            conversation=conversation,
            customer=customer,
            ai_reply=raw_reply,
            user_text=text,
            products_data=products_data,
        )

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

    # ── SUMMARY BUFFER — trigger if interval reached ────────────────────────
    await maybe_summarize_conversation(db, conversation)

    logger.info(
        f"[{business.name}] ({business.business_type.value}) → {customer.whatsapp_phone} | "
        f"intent={intent} first={is_first_message} photo={photo_sent} commande={has_commande}"
    )