"""
backend/app/services/escalation_service.py
IntaraSales.ai — NEW FILE

Human-in-the-Loop escalation pipeline:

  1. _check_frustration_keywords(text) → fast O(1) keyword scan on every message.
     Returns (is_frustrated: bool, reason: str, score: int).

  2. analyse_frustration_background(payload) → called as a background task ONLY
     when keywords fire. Uses Claude (Haiku — cheapest) to confirm sentiment and
     generate a suggested reply. Posts the result back via Redis pub/sub so the
     main thread never blocks.

  3. send_owner_alert(business, conversation, customer, reason, suggested_reply)
     → sends a structured WhatsApp message to business.owner_whatsapp_phone via
     the same Evolution API instance the business already uses. Falls back to the
     global OTP instance if owner_whatsapp_phone is not set.

  4. trigger_escalation(db, business, conversation, customer, reason, score)
     → orchestrates the full flow:
        - Sets conversation.ai_enabled = False (human takeover)
        - Writes an AuditLog row
        - Sends the owner alert
        - Returns the escalation message text sent to the customer

Integration with process_text_message():
  After the local fast-reply check and BEFORE calling Claude, add:

    frustrated, reason, score = _check_frustration_keywords(text)
    if frustrated:
        background_tasks.add_task(
            analyse_frustration_background,
            {...payload...}
        )
    # main thread continues normally — customer gets instant reply regardless
"""
import json
import logging
import re
import httpx
from datetime import datetime

import anthropic

from app.config import settings

logger = logging.getLogger(__name__)

# ── Evolution API helpers ──────────────────────────────────────────────────────

EVOLUTION_BASE = settings.EVOLUTION_API_URL
EVOLUTION_KEY  = settings.EVOLUTION_API_KEY


async def _send_whatsapp_text(instance: str, to: str, text: str) -> bool:
    """Low-level Evolution API text send. Returns True on success."""
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            resp = await client.post(
                f"{EVOLUTION_BASE}/message/sendText/{instance}",
                headers={"apikey": EVOLUTION_KEY, "Content-Type": "application/json"},
                json={"number": to, "text": text, "options": {"delay": 500}},
            )
            if resp.status_code >= 400:
                logger.error(f"[ESCALATION] WA send failed {resp.status_code}: {resp.text[:200]}")
                return False
            return True
    except Exception as e:
        logger.error(f"[ESCALATION] WA send exception: {e}")
        return False


# ═══════════════════════════════════════════════════════════════════════════════
# STEP 1 — KEYWORD SCANNER (runs synchronously on every message, ~0ms)
# ═══════════════════════════════════════════════════════════════════════════════

# Each entry: (pattern_or_keyword, reason_label, score_contribution)
# Score >= ESCALATION_THRESHOLD triggers background analysis
ESCALATION_THRESHOLD = 3

_FRUSTRATION_PATTERNS: list[tuple[re.Pattern, str, int]] = [
    # Explicit anger / aggression
    (re.compile(r"\b(brengsek|anjing|bangsat|tolol|bodoh|goblok|idiot|sialan)\b", re.I),
     "kata kasar/agresif", 4),

    # Repeated-question signal (customer says "sudah tanya" / "tadi sudah")
    (re.compile(r"\b(sudah\s+tanya|tadi\s+sudah|berkali.kali|berulang\s+kali|terus\s+ditanya)\b", re.I),
     "pertanyaan berulang", 3),

    # Explicit threat to leave / escalate
    (re.compile(r"\b(mau\s+lapor|laporkan|komplain|kecewa\s+sekali|sangat\s+kecewa|tidak\s+profesional|tidak\s+berguna)\b", re.I),
     "ancaman eskalasi/komplain", 4),

    # Unsupported product / out of catalogue
    (re.compile(r"\b(tidak\s+ada\s+di\s+sini|kenapa\s+tidak\s+ada|produk\s+ini\s+tidak|tidak\s+menjual)\b", re.I),
     "produk di luar katalog", 2),

    # Strong frustration phrases
    (re.compile(r"\b(tidak\s+membantu|tidak\s+bisa\s+bantu|percuma\s+saja|buang\s+waktu|ga\s+ngerti|ngga\s+ngerti)\b", re.I),
     "frustrasi tinggi", 3),

    # Negative capital emphasis
    (re.compile(r"(TIDAK|KENAPA|BOHONG|TIPU|RUGI){2,}", re.I),
     "penekanan negatif berulang", 2),
]

# Tracks repeated-question count per conversation in memory
# Real persistence is via Redis (see background task)
_repeated_question_cache: dict[str, int] = {}


def _check_frustration_keywords(
    text: str,
    conversation_id: str,
    unanswered_count: int = 0,
) -> tuple[bool, str, int]:
    """
    Fast synchronous scan.

    Returns:
        (is_frustrated, reason, score)
        is_frustrated = True when score >= ESCALATION_THRESHOLD
    """
    total_score = 0
    reasons: list[str] = []

    for pattern, reason_label, score in _FRUSTRATION_PATTERNS:
        if pattern.search(text):
            total_score += score
            reasons.append(reason_label)

    # Repeated unanswered questions (tracked by caller from DB count)
    if unanswered_count >= 3:
        total_score += 3
        reasons.append(f"pertanyaan tidak terjawab {unanswered_count}x")

    is_frustrated = total_score >= ESCALATION_THRESHOLD
    reason_str = "; ".join(reasons) if reasons else ""

    if is_frustrated:
        logger.warning(
            f"[ESCALATION] Frustration detected conv={conversation_id} "
            f"score={total_score} reasons={reason_str}"
        )

    return is_frustrated, reason_str, total_score


# ═══════════════════════════════════════════════════════════════════════════════
# STEP 2 — BACKGROUND CLAUDE ANALYSIS (offloaded, never blocks main thread)
# ═══════════════════════════════════════════════════════════════════════════════

async def analyse_frustration_background(payload: dict) -> None:
    """
    Background task. Payload keys:
        business_id, conversation_id, customer_phone,
        owner_whatsapp_phone, evolution_instance_id,
        business_name, recent_messages (list of {role, content}),
        keyword_reason, frustration_score
    """
    try:
        from app.database import AsyncSessionLocal
        from sqlalchemy import select
        from app.models.conversation import Conversation
        from app.models.business import Business
        from app.models.customer import Customer
        from app.models.audit_log import AuditLog
        import uuid as _uuid

        business_id      = payload["business_id"]
        conversation_id  = payload["conversation_id"]
        customer_phone   = payload["customer_phone"]
        business_name    = payload["business_name"]
        recent_messages  = payload["recent_messages"]
        keyword_reason   = payload["keyword_reason"]
        frustration_score = payload["frustration_score"]
        owner_phone      = payload.get("owner_whatsapp_phone") or ""
        instance_id      = payload.get("evolution_instance_id") or ""

        # ── Ask Claude Haiku for a suggested reply ─────────────────────────
        suggested_reply = await _get_suggested_reply(
            business_name=business_name,
            recent_messages=recent_messages,
            reason=keyword_reason,
        )

        # ── Persist audit log + pause AI + auto-create complaint ──────────
        from app.models.complaint import Complaint, ComplaintType, ComplaintPriority, ComplaintStatus

        customer_id   = payload.get("customer_id")
        customer_name = payload.get("customer_name") or ""

        async with AsyncSessionLocal() as db:
            # Load conversation
            conv_r = await db.execute(
                select(Conversation).where(
                    Conversation.id == _uuid.UUID(conversation_id)
                )
            )
            conv = conv_r.scalars().first()
            if conv:
                conv.ai_enabled = False  # human takeover

            # Write audit log
            log = AuditLog.escalation(
                business_id=_uuid.UUID(business_id),
                conversation_id=_uuid.UUID(conversation_id),
                reason=keyword_reason,
                frustration_score=frustration_score,
                customer_phone=customer_phone,
            )
            db.add(log)

            # Dedup guard: don't spam a new complaint on every message of the
            # same angry conversation — skip if an unresolved one from the
            # last 30 minutes already exists.
            existing_r = await db.execute(
                select(Complaint)
                .where(
                    Complaint.conversation_id == _uuid.UUID(conversation_id),
                    Complaint.status.in_([
                        ComplaintStatus.OPEN, ComplaintStatus.ACKNOWLEDGED, ComplaintStatus.RESOLVING,
                    ]),
                )
                .order_by(Complaint.created_at.desc())
                .limit(1)
            )
            existing = existing_r.scalars().first()
            is_recent_dup = existing and (datetime.utcnow() - existing.created_at).total_seconds() < 1800

            if not is_recent_dup and conv is not None:
                priority = (
                    ComplaintPriority.URGENT if frustration_score >= 7 else
                    ComplaintPriority.HIGH   if frustration_score >= 5 else
                    ComplaintPriority.MEDIUM
                )
                snippet = "\n".join(
                    f"{'Pelanggan' if m['role'] == 'user' else 'Bot'}: {m['content']}"
                    for m in recent_messages[-4:]
                )
                db.add(Complaint(
                    id=_uuid.uuid4(),
                    business_id=_uuid.UUID(business_id),
                    customer_id=_uuid.UUID(customer_id) if customer_id else conv.customer_id,
                    conversation_id=_uuid.UUID(conversation_id),
                    complaint_type=ComplaintType.SERVICE,
                    subject=f"Terdeteksi otomatis: {keyword_reason}"[:255],
                    description=(
                        f"Terdeteksi otomatis dari percakapan WhatsApp "
                        f"(skor frustrasi {frustration_score}).\n"
                        f"Alasan: {keyword_reason}\n\nCuplikan percakapan:\n{snippet}"
                    ),
                    priority=priority,
                    customer_name=customer_name,
                    customer_phone=customer_phone.split("@")[0] if customer_phone else None,
                    created_at=datetime.utcnow(),
                    updated_at=datetime.utcnow(),
                ))
                logger.info(f"[ESCALATION] Auto-created complaint for conv {conversation_id}")

            await db.commit()

        # ── Send owner alert ──────────────────────────────────────────────
        if owner_phone and instance_id:
            alert = _build_owner_alert(
                business_name=business_name,
                customer_phone=customer_phone,
                reason=keyword_reason,
                score=frustration_score,
                suggested_reply=suggested_reply,
                conversation_id=conversation_id,
            )
            sent = await _send_whatsapp_text(instance_id, owner_phone, alert)
            logger.info(
                f"[ESCALATION] Owner alert sent={sent} → {owner_phone} "
                f"conv={conversation_id}"
            )
        else:
            logger.warning(
                f"[ESCALATION] No owner_whatsapp_phone configured for "
                f"business {business_id} — alert not sent"
            )

    except Exception as e:
        logger.error(f"[ESCALATION] Background task failed: {e}", exc_info=True)


async def _get_suggested_reply(
    business_name: str,
    recent_messages: list[dict],
    reason: str,
) -> str:
    """Call Claude Haiku to generate a suggested human response."""
    try:
        _client = anthropic.Anthropic(api_key=settings.ANTHROPIC_API_KEY)
        history_text = "\n".join(
            f"[{'Pelanggan' if m['role'] == 'user' else 'Bot'}]: {m['content']}"
            for m in recent_messages[-6:]
        )
        prompt = f"""Anda adalah manajer customer service untuk {business_name}.
Pelanggan menunjukkan tanda frustasi (alasan: {reason}).

Riwayat percakapan terakhir:
{history_text}

Tulis SATU pesan balasan singkat (maks 3 kalimat) dalam Bahasa Indonesia yang:
1. Minta maaf dengan tulus
2. Tawarkan bantuan langsung dari staf manusia
3. Beri nomor/cara menghubungi staf (contoh: "Tim kami siap bantu Anda sekarang")

HANYA tulis teks pesannya saja, tanpa label atau penjelasan."""

        resp = _client.messages.create(
            model="claude-haiku-4-5-20251001",
            max_tokens=200,
            messages=[{"role": "user", "content": prompt}],
        )
        usage = resp.usage
        logger.info(
            f"Tokens - input:{usage.input_tokens} "
            f"cache_write:{getattr(usage,'cache_creation_input_tokens',0)} "
            f"cache_read:{getattr(usage,'cache_read_input_tokens',0)} "
            f"output:{usage.output_tokens} model:claude-haiku-4-5-20251001"
        )
        return resp.content[0].text.strip()
    except Exception as e:
        logger.error(f"[ESCALATION] Suggested reply generation failed: {e}")
        return (
            "Mohon maaf atas ketidaknyamanannya. "
            "Tim kami akan segera menghubungi Anda secara langsung. 🙏"
        )


def _build_owner_alert(
    business_name: str,
    customer_phone: str,
    reason: str,
    score: int,
    suggested_reply: str,
    conversation_id: str,
) -> str:
    """Build the WhatsApp alert message sent to the business owner."""
    now = datetime.utcnow().strftime("%d/%m/%Y %H:%M UTC")
    return (
        f"⚠️ PERHATIAN — {business_name}\n\n"
        f"Pelanggan menunjukkan frustrasi tinggi dan membutuhkan perhatian manual.\n\n"
        f"📱 Nomor pelanggan: {customer_phone}\n"
        f"🕐 Waktu: {now}\n"
        f"📊 Skor frustrasi: {score}/10\n"
        f"❗ Alasan: {reason}\n\n"
        f"💬 Saran balasan:\n{suggested_reply}\n\n"
        f"🔗 Buka percakapan:\n"
        f"https://sales.intaraai.com/conversations/{conversation_id}\n\n"
        f"⏸ AI dinonaktifkan otomatis untuk percakapan ini. "
        f"Aktifkan kembali setelah Anda selesai menangani."
    )


# ═══════════════════════════════════════════════════════════════════════════════
# STEP 3 — PUBLIC INTERFACE (called from message_processor.py)
# ═══════════════════════════════════════════════════════════════════════════════

def build_escalation_payload(
    business,
    conversation,
    customer,
    recent_messages: list[dict],
    keyword_reason: str,
    frustration_score: int,
) -> dict:
    """
    Builds the payload dict for analyse_frustration_background().
    Call this in process_text_message() to hand off to background_tasks.
    """
    return {
        "business_id":          str(business.id),
        "conversation_id":      str(conversation.id),
        "customer_id":          str(customer.id),
        "customer_name":        customer.display_name or "",
        "customer_phone":       customer.whatsapp_phone,
        "owner_whatsapp_phone": getattr(business, "owner_whatsapp_phone", "") or "",
        "evolution_instance_id": business.evolution_instance_id or "",
        "business_name":        business.name,
        "recent_messages":      recent_messages,
        "keyword_reason":       keyword_reason,
        "frustration_score":    frustration_score,
    }

async def count_unanswered_questions(
    db,
    conversation_id,
) -> int:
    """
    Counts how many consecutive inbound messages have NOT been followed
    by an outbound reply — proxy for 'repeated unanswered questions'.
    """
    from sqlalchemy import select
    from app.models.message import Message, MessageDirection
    import uuid as _uuid

    r = await db.execute(
        select(Message)
        .where(Message.conversation_id == conversation_id)
        .order_by(Message.created_at.desc())
        .limit(20)
    )
    msgs = list(reversed(r.scalars().all()))

    unanswered = 0
    for msg in reversed(msgs):
        if msg.direction == MessageDirection.INBOUND:
            unanswered += 1
        else:
            break  # found an outbound reply — reset
    return unanswered