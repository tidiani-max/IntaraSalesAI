"""
app/routes/qr.py
────────────────
WebSocket endpoint that streams QR codes and WhatsApp connection state
to the frontend settings page.

Flow:
  1. Client connects: ws://.../auth/whatsapp/qr-stream?token=<jwt>
  2. Backend validates JWT → finds business → resolves evolution instance name
  3. Polls Redis for qr:{instance} every second → sends to client
  4. Subscribes to Redis pub/sub channel ws:{business_id} for connection events
  5. On "open" state → sends {"state": "open"} → client shows "connected"
"""
import asyncio
import json
import logging
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query
from jose import jwt, JWTError
from sqlalchemy import select

from app.config import settings
from app.database import AsyncSessionLocal
from app.models.business import Business
from app.redis_client import get_redis

router = APIRouter()
logger = logging.getLogger(__name__)

POLL_INTERVAL = 1.0   # seconds between Redis QR checks
WS_TIMEOUT    = 300   # seconds before auto-close (5 min = QR TTL)


def _decode_token(token: str) -> str | None:
    """Return business_id (str UUID) or None if invalid."""
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        return payload.get("sub")
    except JWTError:
        return None


@router.websocket("/auth/whatsapp/qr-stream")
async def qr_stream(websocket: WebSocket, token: str = Query(...)):
    await websocket.accept()

    # ── Auth ──────────────────────────────────────────────────────────────────
    business_id = _decode_token(token)
    if not business_id:
        await websocket.send_json({"error": "Sesi tidak valid — silakan masuk kembali."})
        await websocket.close(code=1008)
        return

    # ── Load business + instance name ─────────────────────────────────────────
    async with AsyncSessionLocal() as db:
        res = await db.execute(select(Business).where(Business.id == business_id))
        business = res.scalars().first()

    if not business or not business.evolution_instance_id:
        await websocket.send_json({"error": "Instansi WhatsApp belum disiapkan."})
        await websocket.close(code=1011)
        return

    instance   = business.evolution_instance_id
    qr_key     = f"qr:{instance}"
    pubsub_ch  = f"ws:{business_id}"
    last_qr    = None

    redis = await get_redis()
    pubsub = redis.pubsub()
    await pubsub.subscribe(pubsub_ch)

    logger.info(f"[QR-WS] Business {business_id} connected, watching instance '{instance}'")

    try:
        deadline = asyncio.get_event_loop().time() + WS_TIMEOUT

        while asyncio.get_event_loop().time() < deadline:
            # ── Check for pub/sub messages (connection state changes) ─────────
            msg = await pubsub.get_message(ignore_subscribe_messages=True, timeout=0.05)
            if msg and msg.get("type") == "message":
                try:
                    data = json.loads(msg["data"])
                    await websocket.send_json(data)
                    if data.get("state") == "open":
                        logger.info(f"[QR-WS] {business_id} → connected, closing stream")
                        break
                except Exception:
                    pass

            # ── Poll Redis for new QR code ────────────────────────────────────
            qr = await redis.get(qr_key)
            if qr and qr != last_qr:
                last_qr = qr
                await websocket.send_json({"qrcode": {"base64": qr}})

            await asyncio.sleep(POLL_INTERVAL)

    except WebSocketDisconnect:
        logger.info(f"[QR-WS] {business_id} disconnected by client")
    except Exception as e:
        logger.error(f"[QR-WS] Error for {business_id}: {e}")
    finally:
        await pubsub.unsubscribe(pubsub_ch)
        await pubsub.aclose()
        logger.info(f"[QR-WS] Stream closed for {business_id}")