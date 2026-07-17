"""
backend/app/services/conversation_summary_service.py
IntaraSales.ai — NEW FILE

Summary Buffer for Long Conversations

Every 8–10 messages, Claude (Haiku) compresses the conversation into a
3–5 sentence Indonesian summary stored in `conversation.summary` (a new
TEXT column on the Conversation model).

Why this matters:
  - load_conversation_history() currently returns the raw last 10 messages.
  - For conversations > 10 messages, context is silently truncated.
  - With summaries, get_ai_reply() prepends the stored summary as a system
    block so Claude always has full context without ever sending > 10 msgs.

How it integrates with process_text_message():
  1. After every Claude reply, call maybe_summarize_conversation().
  2. It checks: (total_messages % SUMMARY_INTERVAL == 0) and triggers if so.
  3. The summary is stored in Conversation.summary (persisted in DB).
  4. load_conversation_history_with_summary() is the drop-in replacement for
     load_conversation_history() — it prepends the summary as a hidden
     system context block.

DB change required:
  Add to Conversation model:
    summary: Mapped[str] = mapped_column(Text, nullable=True)
    summary_message_count: Mapped[int] = mapped_column(Integer, default=0)

Payment verification helper:
  verify_payment_screenshot_keywords() uses Claude Vision to scan for
  Indonesian payment confirmation keywords and auto-flips order to PAID.
"""
import json
import logging
import re
from datetime import datetime

import anthropic

from app.config import settings

logger = logging.getLogger(__name__)

SUMMARY_INTERVAL = 8   # summarize every N messages
_client = anthropic.Anthropic(api_key=settings.ANTHROPIC_API_KEY)

# ── Indonesian payment keywords (for Vision verification) ─────────────────────
PAYMENT_CONFIRM_KEYWORDS = [
    # Bank / e-wallet success screens
    "berhasil", "sukses", "success", "transfer berhasil",
    "pembayaran berhasil", "transaksi berhasil",
    # Receipt / proof labels
    "bukti transfer", "bukti pembayaran", "struk",
    "nominal", "jumlah", "total transfer",
    # Bank names + transfer indicators
    "bca", "mandiri", "bni", "bri", "gopay", "ovo", "dana", "shopeepay",
    "transfer", "pembayaran", "m-banking", "mobile banking",
    # Date/time stamps (strong evidence it's a receipt)
    "tanggal transaksi", "waktu transaksi",
]


# ═══════════════════════════════════════════════════════════════════════════════
# SUMMARY BUFFER
# ═══════════════════════════════════════════════════════════════════════════════

async def maybe_summarize_conversation(
    db,
    conversation,
) -> bool:
    """
    Call this after every outbound message is saved.
    Returns True if a summary was generated and saved.

    Triggers when:
      - conversation.summary_message_count (new field) % SUMMARY_INTERVAL == 0
      - AND summary_message_count > 0
    """
    from sqlalchemy import select, func
    from app.models.message import Message

    try:
        # Count total messages in this conversation
        count_r = await db.execute(
            select(func.count(Message.id))
            .where(Message.conversation_id == conversation.id)
        )
        total = count_r.scalar() or 0

        # Only summarize when we've hit a new interval boundary
        current_summary_count = getattr(conversation, "summary_message_count", 0) or 0
        if total < SUMMARY_INTERVAL:
            return False
        if total - current_summary_count < SUMMARY_INTERVAL:
            return False

        # Load all messages for summarization
        msgs_r = await db.execute(
            select(Message)
            .where(Message.conversation_id == conversation.id)
            .order_by(Message.created_at.asc())
        )
        messages = msgs_r.scalars().all()

        history = [
            {
                "role": "user" if m.direction.value == "inbound" else "assistant",
                "content": m.content or "[media]",
            }
            for m in messages
        ]

        new_summary = await _generate_summary(history, getattr(conversation, "summary", None))

        if new_summary:
            conversation.summary = new_summary
            conversation.summary_message_count = total

            # Audit log
            from app.models.audit_log import AuditLog, AuditEventType
            import uuid
            log = AuditLog(
                id=uuid.uuid4(),
                business_id=conversation.business_id,
                event_type=AuditEventType.CONVERSATION_SUMMARIZED,
                entity_type="conversation",
                entity_id=str(conversation.id),
                description=f"Percakapan diringkas pada pesan ke-{total}.",
                actor="system:summary_buffer",
                conversation_id=conversation.id,
            )
            db.add(log)

            logger.info(
                f"[SUMMARY] Conversation {conversation.id} summarized "
                f"at message {total}"
            )
            return True

    except Exception as e:
        logger.error(f"[SUMMARY] maybe_summarize_conversation failed: {e}", exc_info=True)

    return False


async def _generate_summary(
    history: list[dict],
    existing_summary: str | None,
) -> str | None:
    """
    Call Claude Haiku to produce a 3–5 sentence Indonesian summary.
    Includes the previous summary so context accumulates, not replaces.
    """
    try:
        history_text = "\n".join(
            f"[{'Pelanggan' if m['role'] == 'user' else 'Bot'}]: {m['content'][:300]}"
            for m in history[-20:]   # last 20 at most
        )

        prev_context = ""
        if existing_summary:
            prev_context = (
                f"Ringkasan sebelumnya:\n{existing_summary}\n\n"
                f"Percakapan terbaru:\n"
            )

        prompt = f"""{prev_context}{history_text}

Buat ringkasan percakapan di atas dalam 3-5 kalimat Bahasa Indonesia.
Sertakan:
- Produk/layanan yang diminati pelanggan
- Status pesanan atau pendaftaran (jika ada)
- Masalah atau pertanyaan yang belum terjawab
- Informasi pelanggan yang sudah dikumpulkan (nama, nomor, dll.)

Hanya tulis ringkasannya saja, tanpa label atau penjelasan tambahan."""

        resp = _client.messages.create(
            model="claude-haiku-4-5-20251001",
            max_tokens=300,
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
        logger.error(f"[SUMMARY] _generate_summary failed: {e}")
        return None


async def load_conversation_history_with_summary(
    db,
    conversation,
    max_recent: int = 8,
) -> list[dict]:
    """
    Drop-in replacement for load_conversation_history().

    Returns recent messages PLUS injects the stored summary as a
    synthetic 'assistant' message at the start of the history if present.
    This gives Claude full context even for 100-message conversations.
    """
    from sqlalchemy import select
    from app.models.message import Message, MessageDirection

    r = await db.execute(
        select(Message)
        .where(Message.conversation_id == conversation.id)
        .order_by(Message.created_at.desc())
        .limit(max_recent)
    )
    messages = list(reversed(r.scalars().all()))

    history = [
        {
            "role": "user" if m.direction == MessageDirection.INBOUND else "assistant",
            "content": m.content or "[media]",
        }
        for m in messages
    ]

    # Prepend summary as a synthetic assistant context message
    summary = getattr(conversation, "summary", None)
    if summary:
        history = [
            {
                "role": "assistant",
                "content": (
                    f"[RINGKASAN PERCAKAPAN SEBELUMNYA — KONTEKS INTERNAL]:\n{summary}"
                ),
            }
        ] + history

    return history


# ═══════════════════════════════════════════════════════════════════════════════
# PAYMENT VERIFICATION HELPER (Vision-based keyword extraction)
# ═══════════════════════════════════════════════════════════════════════════════

async def verify_payment_screenshot_keywords(
    image_url: str,
    expected_amount: float | None = None,
) -> dict:
    """
    Uses Claude Vision to verify an Indonesian payment screenshot.

    Returns:
        {
            "is_confirmed": bool,
            "confidence": "high" | "medium" | "low",
            "detected_keywords": list[str],
            "detected_amount": float | None,
            "raw_text": str,
        }

    Integration: Call from _handle_payment_screenshot() BEFORE the generic
    classification. If is_confirmed=True and confidence in ("high","medium"),
    immediately flip the linked order/appointment to PAID.
    """
    try:
        # Build image block
        if image_url.startswith("data:"):
            header, b64 = image_url.split(",", 1)
            mime = header.split(":")[1].split(";")[0]
            image_block = {
                "type": "image",
                "source": {"type": "base64", "media_type": mime, "data": b64},
            }
        else:
            image_block = {
                "type": "image",
                "source": {"type": "url", "url": image_url},
            }

        amount_hint = (
            f"Jumlah yang diharapkan: Rp {expected_amount:,.0f}.\n"
            if expected_amount else ""
        )

        prompt = f"""Analisis gambar ini. Apakah ini bukti pembayaran/transfer yang valid?

{amount_hint}

Jawab dalam format JSON (hanya JSON, tanpa markdown):
{{
  "is_payment_proof": true/false,
  "confidence": "high/medium/low",
  "detected_keywords": ["kata1", "kata2"],
  "detected_amount": null_atau_angka,
  "reason": "penjelasan singkat"
}}

Cari kata kunci: {', '.join(PAYMENT_CONFIRM_KEYWORDS[:15])}
Deteksi juga nominal transfer jika terlihat jelas."""

        resp = _client.messages.create(
            model="claude-haiku-4-5-20251001",
            max_tokens=300,
            messages=[
                {
                    "role": "user",
                    "content": [image_block, {"type": "text", "text": prompt}],
                }
            ],
        )
        usage = resp.usage
        logger.info(
            f"Tokens - input:{usage.input_tokens} "
            f"cache_write:{getattr(usage,'cache_creation_input_tokens',0)} "
            f"cache_read:{getattr(usage,'cache_read_input_tokens',0)} "
            f"output:{usage.output_tokens} model:claude-haiku-4-5-20251001"
        )

        raw = resp.content[0].text.strip()
        # Strip markdown fences if present
        raw = re.sub(r"```(?:json)?", "", raw).strip().rstrip("`").strip()

        result = json.loads(raw)

        return {
            "is_confirmed":       bool(result.get("is_payment_proof", False)),
            "confidence":         result.get("confidence", "low"),
            "detected_keywords":  result.get("detected_keywords", []),
            "detected_amount":    result.get("detected_amount"),
            "raw_text":           result.get("reason", ""),
        }

    except json.JSONDecodeError:
        logger.warning(f"[PAYMENT VERIFY] JSON parse failed — raw: {raw[:200]}")
        # Fallback: keyword search on raw text
        raw_lower = (raw or "").lower()
        detected = [k for k in PAYMENT_CONFIRM_KEYWORDS if k in raw_lower]
        return {
            "is_confirmed":      len(detected) >= 2,
            "confidence":        "low",
            "detected_keywords": detected,
            "detected_amount":   None,
            "raw_text":          raw,
        }

    except Exception as e:
        logger.error(f"[PAYMENT VERIFY] verify_payment_screenshot_keywords failed: {e}")
        return {
            "is_confirmed":      False,
            "confidence":        "low",
            "detected_keywords": [],
            "detected_amount":   None,
            "raw_text":          "",
        }