"""
app/routes/webhook.py
Evolution API v2.3.7 webhook receiver — fully multi-tenant.
v4 — Added documentMessage handling (PDF passport etc.)
     documentMessage routes to process_image_message() same as imageMessage.
"""
import logging
import httpx
import json
from fastapi import APIRouter, Request, BackgroundTasks, Response
from sqlalchemy import select
from app.database import AsyncSessionLocal as SessionLocal
from app.models.business import Business
from app.services.message_processor import (
    get_or_create_customer,
    get_or_create_conversation,
    process_text_message,
    process_image_message,
)
from app.services import whatsapp_service   # ← ADD THIS
from app.redis_client import redis_set, redis_get, get_redis, redis_set_nx  # ✅ Added get_redis
from app.config import settings

router = APIRouter()
logger = logging.getLogger(__name__)

EVOLUTION_BASE = settings.EVOLUTION_API_URL
EVOLUTION_KEY  = settings.EVOLUTION_API_KEY
WEBHOOK_SECRET = settings.META_VERIFY_TOKEN

QR_TTL_SECONDS = 300

# Short filler words that mean "yes this is it" — no AI reply needed
FILLER_WORDS = {
    "ini", "itu", "ok", "oke", "okay", "done", "sudah", "ya", "yap", "yep",
    "iya", "siap", "oke siap", "ok siap", "udah", "udah nih", "sudah nih",
    "ini dia", "nih", "kirim", "sudah kirim", "sudah transfer", "sdh",
}


# ── Utilities ──────────────────────────────────────────────────────────────────

def _headers() -> dict:
    return {"apikey": EVOLUTION_KEY, "Content-Type": "application/json"}


def normalize_jid(raw: str) -> str:
    if not raw:
        return raw
    if "@" in raw:
        local, domain = raw.rsplit("@", 1)
        return f"{local.split(':')[0]}@{domain}"
    return f"{raw}@s.whatsapp.net"


def _extract_qr(data: dict) -> str | None:
    qrcode = data.get("qrcode")
    if isinstance(qrcode, dict) and qrcode.get("base64"):
        return qrcode["base64"]
    return data.get("base64") or None


def _is_filler(text: str) -> bool:
    """Return True if text is a short filler word that needs no AI reply."""
    return text.strip().lower() in FILLER_WORDS


async def _fetch_base64_from_evolution(instance_name: str, key: dict) -> str | None:
    """Ask Evolution to re-download + decrypt WhatsApp media and return base64.
    Retries a few times since Evolution may need a moment to have the
    encrypted media ready right after the webhook fires.
    """
    import asyncio
    for attempt in range(3):
        try:
            async with httpx.AsyncClient(timeout=15) as client:
                resp = await client.post(
                    f"{EVOLUTION_BASE}/chat/getBase64FromMediaMessage/{instance_name}",
                    headers=_headers(),
                    json={"message": {"key": key}, "convertToMp4": False},
                )
                logger.info(f"getBase64 response (attempt {attempt+1}): status={resp.status_code} body={resp.text[:300]}")
                if resp.status_code in (200, 201):
                    result = resp.json()
                    b64 = result.get("base64") or (result.get("data") or {}).get("base64")
                    if b64 and len(b64) > 100:
                        mime = result.get("mimetype", "image/jpeg")
                        data_uri = f"data:{mime};base64,{b64}"
                        try:
                            from app.services.storage_service import upload_base64
                            public_url = await upload_base64(data_uri, folder="intara/whatsapp-media")
                            return public_url
                        except Exception as e:
                            logger.warning(f"Cloudinary upload failed, falling back to base64: {e}")
                            return data_uri
                    else:
                        logger.warning(f"getBase64 returned no base64 on attempt {attempt+1}. Keys: {list(result.keys())}")
        except Exception as e:
            logger.warning(f"Evolution base64 fetch failed (attempt {attempt+1}): {e}")
        if attempt < 2:
            await asyncio.sleep(1.5)
    return None

async def _extract_image_url(data: dict, instance_name: str, key: dict) -> str | None:
    msg = data.get("message", {})
    image_msg = msg.get("imageMessage", {}) if msg else {}

    b64 = image_msg.get("base64")
    if b64 and len(b64) > 100:
        mime = image_msg.get("mimetype", "image/jpeg")
        data_uri = f"data:{mime};base64,{b64}"
        try:
            from app.services.storage_service import upload_base64
            return await upload_base64(data_uri, folder="intara/whatsapp-media")
        except Exception as e:
            logger.warning(f"Cloudinary upload failed for inline base64, using data URI: {e}")
            return data_uri

    if instance_name and key.get("id"):
        data_uri = await _fetch_base64_from_evolution(instance_name, key)
        if data_uri:
            return data_uri

    # We deliberately do NOT fall back to the raw WhatsApp media URL —
    # it is end-to-end encrypted (.enc) and unusable without the decrypt
    # step above. Returning it would silently save a broken link.
    logger.error(f"Could not decrypt image media for instance '{instance_name}', key={key.get('id')}")
    return None


async def _extract_document_url(data: dict, instance_name: str, key: dict) -> str | None:
    msg = data.get("message", {})
    doc_msg = msg.get("documentMessage", {}) if msg else {}

    # 1. Inline base64 — upload to Cloudinary, don't store raw
    b64 = doc_msg.get("base64")
    if b64 and len(b64) > 100:
        mime = doc_msg.get("mimetype", "application/pdf")
        data_uri = f"data:{mime};base64,{b64}"
        try:
            from app.services.storage_service import upload_base64
            public_url = await upload_base64(data_uri, folder="intara/whatsapp-media")
            if public_url:
                return public_url
        except Exception as e:
            logger.warning(f"Cloudinary upload failed for inline document base64: {e}")
            return data_uri

    # 2. Ask Evolution to decrypt and return base64
    if instance_name and key.get("id"):
        data_uri = await _fetch_base64_from_evolution(instance_name, key)
        if data_uri:
            return data_uri

    # 3. Last resort — raw URL
    url = doc_msg.get("url") or data.get("mediaUrl") or data.get("media_url")
    if url and str(url).startswith("http"):
        return str(url)

    return None
# ── JID resolution ─────────────────────────────────────────────────────────────

async def resolve_lid(instance_name: str, lid: str, push_name: str | None) -> str | None:
    if not push_name or push_name == lid.split("@")[0]:
        return None
    try:
        async with httpx.AsyncClient(timeout=8) as client:
            resp = await client.post(
                f"{EVOLUTION_BASE}/chat/findContacts/{instance_name}",
                headers=_headers(),
                json={"where": {"pushName": push_name}},
            )
            if resp.status_code != 200:
                return None
            phone_contacts = [c for c in resp.json() if "@s.whatsapp.net" in c.get("id", "")]
            if not phone_contacts:
                return None
            if len(phone_contacts) == 1:
                jid = normalize_jid(phone_contacts[0]["id"])
                logger.info(f"@lid resolved: {lid} → {jid}")
                return jid
            for c in phone_contacts:
                cjid = normalize_jid(c["id"])
                try:
                    async with httpx.AsyncClient(timeout=5) as c2:
                        r = await c2.post(
                            f"{EVOLUTION_BASE}/chat/findMessages/{instance_name}",
                            headers=_headers(),
                            json={"where": {"remoteJid": cjid, "fromMe": False}},
                        )
                        if r.status_code == 200:
                            msgs = r.json()
                            recs = msgs if isinstance(msgs, list) else msgs.get("messages", {}).get("records", [])
                            if recs:
                                logger.info(f"@lid disambiguated: {lid} → {cjid}")
                                return cjid
                except Exception:
                    pass
            fallback = normalize_jid(phone_contacts[0]["id"])
            logger.warning(f"@lid ambiguous, using: {lid} → {fallback}")
            return fallback
    except Exception as e:
        logger.error(f"LID resolution error: {e}")
        return None


async def resolve_jid(instance_name: str, raw_jid: str, push_name: str | None) -> tuple[str | None, str]:
    if not raw_jid:
        return None, raw_jid
    norm = normalize_jid(raw_jid)
    domain = norm.split("@")[1] if "@" in norm else ""
    if domain == "s.whatsapp.net":
        return norm, raw_jid
    if domain == "g.us":
        return None, raw_jid
    if domain == "lid":
        resolved = await resolve_lid(instance_name, norm, push_name)
        return (resolved or norm), norm
    logger.warning(f"Unknown JID domain '{domain}': {raw_jid}")
    return None, raw_jid


# ── HTTP endpoints ─────────────────────────────────────────────────────────────

@router.get("/webhook/qr/{instance_name}")
async def get_qr_for_instance(instance_name: str):
    qr = await redis_get(f"qr:{instance_name}")
    return {"qr_code": qr, "ready": bool(qr)}


@router.post("/webhook")
async def webhook_receiver(request: Request, background_tasks: BackgroundTasks):
    """Enhanced with detailed logging for QR code tracking."""
    incoming_secret = request.headers.get("X-Webhook-Secret", "")
    if WEBHOOK_SECRET and incoming_secret and incoming_secret != WEBHOOK_SECRET:
        client_ip = request.client.host if request.client else "unknown"
        logger.warning(f"[WEBHOOK] Rejected — bad secret from {client_ip}")
        return Response(status_code=403)
 
    try:
        body  = await request.json()
        event = body.get("event", "")
        instance = body.get("instance", "unknown")
 
        # ✅ Log ALL events with timestamp
        logger.info(f"[WEBHOOK] Event received: event='{event}' instance='{instance}'")
 
        if event in ("qrcode.updated", "QRCODE_UPDATED"):
            qr = _extract_qr(body.get("data", {}))
            if instance and qr:
                # Store in Redis with TTL
                await redis_set(f"qr:{instance}", qr, ttl_seconds=QR_TTL_SECONDS)
                qr_preview = qr[:50] + "..." if len(qr) > 50 else qr
                logger.info(
                    f"[WEBHOOK] ✅ QR CODE STORED in Redis\n"
                    f"         Instance: {instance}\n"
                    f"         Redis Key: qr:{instance}\n"
                    f"         QR Length: {len(qr)} chars\n"
                    f"         TTL: {QR_TTL_SECONDS} seconds"
                )
                # Verify it was actually stored
                verify = await redis_get(f"qr:{instance}")
                if verify:
                    logger.debug(f"[WEBHOOK] ✅ QR code verified in Redis")
                else:
                    logger.error(f"[WEBHOOK] ❌ FAILED to verify QR in Redis after storage!")
            else:
                logger.warning(
                    f"[WEBHOOK] QR event received but missing data:\n"
                    f"         instance='{instance}' (expected: non-empty)\n"
                    f"         qr_found={bool(qr)} (expected: True)"
                )
            return {"status": "ok"}
 
        # CONNECTION_UPDATE handler with logging
        if event in ("connection.update", "CONNECTION_UPDATE"):
            data = body.get("data", {})
            state = data.get("state", "")
            logger.info(f"[WEBHOOK] Connection update: instance='{instance}' state='{state}'")
            
            if instance and state:
                async with SessionLocal() as db:
                    res = await db.execute(
                        select(Business).where(Business.evolution_instance_id == instance)
                    )
                    business = res.scalars().first()
 
                if business:
                    logger.info(f"[WEBHOOK] Connection state for '{business.name}': {state}")
                    channel = f"ws:{str(business.id)}"
                    r = await get_redis()
                    payload = json.dumps({"state": state})
                    await r.publish(channel, payload)

                    async with SessionLocal() as db:
                        res = await db.execute(
                            select(Business).where(Business.id == business.id)
                        )
                        biz = res.scalars().first()
                        if biz:
                            if state == "open":
                                biz.whatsapp_connected = True
                                await db.commit()
                                logger.info(f"[WEBHOOK] ✅ Business '{business.name}' marked as connected")
                            elif state in ("close", "closed", "connecting"):
                                biz.whatsapp_connected = False
                                await db.commit()
                                logger.info(
                                    f"[WEBHOOK] ⚠️ Business '{business.name}' marked as "
                                    f"disconnected (state='{state}')"
                                )
                else:
                    logger.warning(f"[WEBHOOK] No business found for instance '{instance}'")
 
            return {"status": "ok"}
 
        # Messages
        if event != "messages.upsert":
            logger.debug(f"[WEBHOOK] Event '{event}' ignored")
            return {"status": "ignored"}
 
        logger.debug(f"[WEBHOOK] Queueing message processing for instance '{instance}'")
        background_tasks.add_task(process_webhook_data, body)
        return {"status": "received"}
 
    except Exception as e:
        logger.error(f"[WEBHOOK] Parse error: {e}", exc_info=True)
        return {"status": "error"}

# ── Core message processing ────────────────────────────────────────────────────

async def process_webhook_data(body: dict):
    """
    Routes incoming WhatsApp messages to the correct Business.
    - Text       → local fast-reply or AI reply
    - Image      → vision analysis (payment proof / product / document)
    - Document   → treated same as image (PDF passport, KTP scan, etc.)
    - Audio      → ignored
    """
    async with SessionLocal() as db:
        try:
            data = body.get("data", {})
            key  = data.get("key", {})

            if key.get("fromMe") is True:
                return

            message_id = key.get("id", "")
            if message_id:
                dedup_key = f"processed_msg:{message_id}"
                claimed = await redis_set_nx(dedup_key, "1", ttl_seconds=3600)
                if not claimed:
                    logger.info(f"[WEBHOOK] Duplicate delivery of message_id={message_id} — skipping")
                    return

            instance_name = body.get("instance")
            if not instance_name:
                logger.warning("Webhook body missing 'instance' field — dropped")
                return

            res = await db.execute(
                select(Business).where(Business.evolution_instance_id == instance_name)
            )
            business = res.scalars().first()
            if not business:
                logger.warning(f"No business found for instance '{instance_name}' — dropped")
                return
            if not business.is_active:
                logger.info(f"Business '{business.name}' is inactive — dropped")
                return

            raw_remote = key.get("remoteJid", "")
            push_name  = data.get("pushName")
            customer_jid, raw_jid = await resolve_jid(instance_name, raw_remote, push_name)
            if not customer_jid:
                logger.warning(f"[{business.name}] Dropping — unresolvable JID: '{raw_remote}'")
                return

            biz_local  = (business.whatsapp_business_phone or "").split("@")[0].split(":")[0].lstrip("+")
            cust_local = customer_jid.split("@")[0].lstrip("+")
            if cust_local and biz_local and cust_local == biz_local:
                logger.debug(f"[{business.name}] Ignoring own message from {customer_jid}")
                return

            message_type = data.get("messageType", "")

            # ── Audio: ignore ──────────────────────────────────────────────
            if message_type == "audioMessage":
                logger.debug(f"[{business.name}] Audio message ignored")
                return

            customer     = await get_or_create_customer(db, business.id, customer_jid, raw_jid)
            conversation = await get_or_create_conversation(db, business.id, customer.id)

            # ── Image: vision analysis ─────────────────────────────────────
            if message_type == "imageMessage":
                msg_obj = data.get("message", {})
                img_msg = msg_obj.get("imageMessage", {}) if msg_obj else {}
                img_mimetype = img_msg.get("mimetype", "image/jpeg")
                image_url = await _extract_image_url(data, business.evolution_instance_id, key)
                if image_url:
                    logger.info(f"[{business.name}] Image from {customer_jid}")
                    await process_image_message(
                        db, business, conversation, customer,
                        image_url, key.get("id", ""),
                        media_type="image",
                        mimetype=img_mimetype,
                    )
                    await db.commit()
                    logger.info(f"[{business.name}] ✅ Image processed from {customer_jid}")
                else:
                    logger.warning(f"[{business.name}] Image decryption failed — notifying customer")
                    try:
                        await whatsapp_service.send_text_message(
                            phone_number_id=business.evolution_instance_id,
                            access_token=settings.EVOLUTION_API_KEY,
                            to=customer_jid,
                            text="Maaf, kami belum bisa memproses gambar Anda. Bisa kirim ulang? 🙏",
                        )
                    except Exception as e:
                        logger.error(f"Failed to notify customer of image failure: {e}")
                return

            # ── Document (PDF, etc.): treat same as image for AI vision ───
            if message_type == "documentMessage":
                msg_obj  = data.get("message", {})
                doc_msg  = msg_obj.get("documentMessage", {}) if msg_obj else {}
                mimetype = doc_msg.get("mimetype", "")
                filename = doc_msg.get("fileName", "")
                logger.info(
                    f"[{business.name}] Document from {customer_jid}: "
                    f"filename='{filename}' mime='{mimetype}'"
                )
                doc_url = await _extract_document_url(data, business.evolution_instance_id, key)
                if doc_url:
                    await process_image_message(
                        db, business, conversation, customer,
                        doc_url, key.get("id", ""),
                        media_type="document",
                        filename=filename,
                        mimetype=mimetype,
                    )
                    await db.commit()
                    logger.info(f"[{business.name}] ✅ Document processed from {customer_jid}")
                else:
                    logger.info(f"[{business.name}] Document message but no usable URL — dropped")
                return

            # ── Text ───────────────────────────────────────────────────────
            msg_obj = data.get("message", {})
            text = (
                msg_obj.get("conversation")
                or msg_obj.get("extendedTextMessage", {}).get("text")
            )

            if not text:
                return

            # ── Filler word guard: skip AI if user just typed "ini"/"ok" ──
            # after we already processed the media they sent
            if _is_filler(text):
                logger.info(
                    f"[{business.name}] Filler word '{text}' from {customer_jid} — "
                    f"skipping AI (media already processed)"
                )
                await db.commit()
                return

            await process_text_message(
                db, business, conversation, customer, text, key.get("id"),
            )

            await db.commit()
            logger.info(f"[{business.name}] ✅ Processed text from {customer_jid}")

        except Exception as e:
            await db.rollback()
            logger.error(f"WEBHOOK ERROR for instance '{body.get('instance')}': {e}", exc_info=True)