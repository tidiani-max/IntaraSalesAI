"""
app/routes/subscription.py
───────────────────────────
Payment Bridge subscription billing — production ready.

MIGRATION FROM MIDTRANS TO PAYMENT BRIDGE:
  - Calls Payment Bridge API instead of Midtrans Snap
  - Uses X-Product-Code + X-Api-Key for authentication
  - Uses X-Bridge-Signature for webhook verification
  - Same business logic, different gateway

Endpoints:
  POST /subscription/create-transaction
      → Creates a Payment Bridge transaction for Rp 350.000
      → Returns { snap_token, order_id, payment_url }

  POST /subscription/notification
      → Payment Bridge webhook — called after payment
      → Verifies X-Bridge-Signature
      → Sets subscription_status = ACTIVE for 30 days

  GET  /subscription/status
      → Returns current subscription info

  POST /subscription/check-expiry   (internal scheduler)
      → Scans all businesses, suspends expired ones
"""
import hmac
import hashlib
import logging
import uuid
from datetime import datetime, timedelta, timezone
import json

import httpx
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.database import get_db
from app.dependencies import get_current_business
from app.models.business import Business, BusinessStatus, SubscriptionStatus

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/subscription", tags=["Subscription"])

# ── Payment Bridge base URL ────────────────────────────────────────────────────
PAYMENT_BRIDGE_API_URL = settings.PAYMENT_BRIDGE_API_URL or "https://paymentbridge.intaraai.com"


def _payment_bridge_headers() -> dict:
    """Headers for Payment Bridge API requests"""
    return {
        "X-Product-Code": settings.PAYMENT_BRIDGE_PRODUCT_CODE,
        "X-Api-Key": settings.PAYMENT_BRIDGE_API_KEY,
        "Content-Type": "application/json",
    }


def _make_order_id(business_id) -> str:
    """Unique order id per payment attempt: sub-<business_short>-<timestamp>"""
    short = str(business_id)[:8]
    ts = int(datetime.now(timezone.utc).timestamp())
    return f"sub-{short}-{ts}"


def _verify_bridge_signature(payload: bytes, signature_header: str) -> bool:
    """
    Verify Payment Bridge webhook signature.
    
    Calculation:
    signature = HMAC-SHA256(payload, webhook_secret).hexdigest()
    
    Then compare with X-Bridge-Signature header using constant-time comparison.
    """
    secret = settings.PAYMENT_BRIDGE_WEBHOOK_SECRET
    if not secret:
        logger.warning("[PAYMENT_BRIDGE] Webhook secret not configured!")
        return False
    
    calculated_signature = hmac.new(
        secret,
        payload,
        hashlib.sha256
    ).hexdigest()
    
    # Use constant-time comparison to prevent timing attacks
    return hmac.compare_digest(calculated_signature, signature_header)


# ── Schemas ────────────────────────────────────────────────────────────────────

class CreateTransactionResponse(BaseModel):
    snap_token: str
    order_id: str
    payment_url: str


# ── Routes ─────────────────────────────────────────────────────────────────────

@router.post("/create-transaction", response_model=CreateTransactionResponse)
async def create_transaction(
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    """
    Creates a Payment Bridge transaction for the monthly subscription.
    Returns the payment URL the frontend redirects to.
    """
    if not settings.PAYMENT_BRIDGE_API_KEY or not settings.PAYMENT_BRIDGE_PRODUCT_CODE:
        raise HTTPException(
            status_code=503,
            detail="Payment Bridge belum dikonfigurasi. Hubungi administrator.",
        )

    order_id = _make_order_id(business.id)
    amount_idr = settings.SUBSCRIPTION_PRICE_IDR

    payload = {
        "gatewayId": settings.PAYMENT_BRIDGE_GATEWAY_ID,
        "internalOrderId": order_id,
        "grossAmount": amount_idr,
        "callbackTarget": f"{settings.BACKEND_URL}/subscription/notification",
        "customer": {
            "id": str(business.id),
            "name": business.name,
            "email": business.email or "",
            "phone": business.phone_number or "",
        },
        "items": [
            {
                "itemCode": "monthly-subscription",
                "itemName": "Intara Sales AI — Langganan Bulanan",
                "qty": 1,
                "price": amount_idr,
            }
        ],
    }

    try:
        async with httpx.AsyncClient(timeout=15) as client:
            resp = await client.post(
                f"{PAYMENT_BRIDGE_API_URL}/api/v1/payments/create",
                json=payload,
                headers=_payment_bridge_headers(),
            )

        if resp.status_code not in (200, 201):
            logger.error(
                f"[PAYMENT_BRIDGE] Create failed: {resp.status_code} {resp.text}"
            )
            raise HTTPException(
                status_code=502,
                detail=f"Gagal membuat transaksi: {resp.text}",
            )

        data = resp.json()
        snap_token = data.get("snapToken") or data.get("token", "")
        redirect_url = data.get("redirectUrl") or ""

        if not snap_token:
            raise HTTPException(
                status_code=502,
                detail="Payment Bridge tidak mengembalikan token.",
            )

        # Save the pending order_id so we can match the webhook
        business.midtrans_order_id = order_id  # Keep same field name for compatibility
        await db.flush()
        await db.commit()

        logger.info(
            f"[PAYMENT_BRIDGE] Transaction created for '{business.name}': "
            f"order={order_id}, snap_token={snap_token[:20]}..."
        )

        return CreateTransactionResponse(
            snap_token=snap_token,
            order_id=order_id,
            payment_url=redirect_url,
        )

    except httpx.RequestError as e:
        logger.error(f"[PAYMENT_BRIDGE] Request error: {e}")
        raise HTTPException(
            status_code=502,
            detail=f"Koneksi ke Payment Bridge gagal: {str(e)}",
        )


@router.post("/notification")
async def payment_bridge_notification(request: Request, db: AsyncSession = Depends(get_db)):
    """
    Payment Bridge webhook endpoint.
    Receives POST with payment notification after transaction.
    
    Headers:
    - X-Bridge-Signature: HMAC-SHA256 signature for verification
    
    Body contains:
    - event: payment event type
    - internal_order_id: our order ID
    - transaction_status: settlement, pending, deny, etc.
    """
    # Get raw body for signature verification
    raw_body = await request.body()

    # Verify signature from header
    signature_header = request.headers.get("X-Bridge-Signature", "")
    if not signature_header:
        logger.warning("[PAYMENT_BRIDGE] Missing X-Bridge-Signature header")
        raise HTTPException(status_code=400, detail="Missing signature")

    if not _verify_bridge_signature(raw_body, signature_header):
        logger.warning("[PAYMENT_BRIDGE] Invalid signature")
        raise HTTPException(status_code=400, detail="Invalid signature")

    try:
        body = json.loads(raw_body)
    except json.JSONDecodeError:
        logger.error("[PAYMENT_BRIDGE] Invalid JSON payload")
        raise HTTPException(status_code=400, detail="Invalid JSON")

    logger.info(f"[PAYMENT_BRIDGE] Notification received: {body}")

    order_id = body.get("internal_order_id", "")
    event = body.get("event", "")
    transaction_status = body.get("transaction_status", "")

    # ── Find the business by order_id ──────────────────────────────────────
    result = await db.execute(
        select(Business).where(Business.midtrans_order_id == order_id)
    )
    business = result.scalar_one_or_none()

    if not business:
        logger.warning(f"[PAYMENT_BRIDGE] No business found for order {order_id}")
        # Return 200 so Payment Bridge doesn't keep retrying
        return {"status": "ignored", "reason": "business not found"}

    now = datetime.now(timezone.utc)

    # ── Payment success (settlement) ────────────────────────────────────────
    if transaction_status in ("settlement", "capture"):
        # Extend 30 days from now (or from current expiry if still active)
        base = business.subscription_expires_at
        if base and base > now:
            new_expiry = base + timedelta(days=30)
        else:
            new_expiry = now + timedelta(days=30)

        business.subscription_status = SubscriptionStatus.ACTIVE
        business.subscription_expires_at = new_expiry
        # Re-enable business if it was suspended
        business.is_active = True
        await db.flush()
        await db.commit()

        logger.info(
            f"[PAYMENT_BRIDGE] ✅ Payment confirmed for '{business.name}' "
            f"— subscription active until {new_expiry.date()}"
        )
        return {
            "status": "ok",
            "subscription_until": str(new_expiry.date()),
        }

    # ── Payment pending ────────────────────────────────────────────────────
    if transaction_status == "pending":
        logger.info(f"[PAYMENT_BRIDGE] Payment pending for order {order_id}")
        return {"status": "pending"}

    # ── Payment failed / cancelled / expired ───────────────────────────────
    if transaction_status in ("deny", "cancel", "expire", "failure"):
        logger.info(
            f"[PAYMENT_BRIDGE] Payment failed/cancelled for order {order_id}: "
            f"{transaction_status}"
        )
        # Don't immediately suspend — let the scheduler handle it when subscription expires
        return {"status": "failed", "transaction_status": transaction_status}

    logger.warning(f"[PAYMENT_BRIDGE] Unknown transaction_status: {transaction_status}")
    return {"status": "unhandled", "transaction_status": transaction_status}


@router.get("/status")
async def get_subscription_status(business: Business = Depends(get_current_business)):
    """
    Returns the subscription status for the current business.
    Frontend uses this to show the trial banner and subscription card.
    """
    now = datetime.now(timezone.utc)

    # Calculate days remaining
    days_remaining = None
    if business.subscription_status == SubscriptionStatus.TRIAL and business.trial_ends_at:
        delta = business.trial_ends_at - now
        days_remaining = max(0, delta.days)
    elif business.subscription_status == SubscriptionStatus.ACTIVE and business.subscription_expires_at:
        delta = business.subscription_expires_at - now
        days_remaining = max(0, delta.days)

    is_expired = (
        business.subscription_status
        in (SubscriptionStatus.EXPIRED, SubscriptionStatus.SUSPENDED)
        or (
            business.subscription_status == SubscriptionStatus.TRIAL
            and business.trial_ends_at
            and business.trial_ends_at < now
        )
        or (
            business.subscription_status == SubscriptionStatus.ACTIVE
            and business.subscription_expires_at
            and business.subscription_expires_at < now
        )
    )

    return {
        "subscription_status": business.subscription_status,
        "trial_ends_at": (
            business.trial_ends_at.isoformat() if business.trial_ends_at else None
        ),
        "subscription_expires_at": (
            business.subscription_expires_at.isoformat()
            if business.subscription_expires_at
            else None
        ),
        "days_remaining": days_remaining,
        "is_expired": is_expired,
        "price_idr": settings.SUBSCRIPTION_PRICE_IDR,
        "whatsapp_connected": business.whatsapp_connected,
    }


@router.post("/check-expiry")
async def check_expiry(
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    """
    Internal endpoint — called daily by a cron job or scheduler.
    Protected by ADMIN_SECRET_KEY header.

    Scans all businesses:
    - Trial expired  → mark EXPIRED, disconnect WhatsApp
    - Subscription expired → mark EXPIRED, disconnect WhatsApp
    """
    admin_key = request.headers.get("X-Admin-Key", "")
    if admin_key != settings.ADMIN_SECRET_KEY:
        raise HTTPException(status_code=403, detail="Forbidden")

    now = datetime.now(timezone.utc)
    result = await db.execute(select(Business))
    businesses = result.scalars().all()

    suspended_count = 0
    skipped_count = 0

    for biz in businesses:
        should_suspend = False

        if biz.subscription_status == SubscriptionStatus.TRIAL:
            if biz.trial_ends_at and biz.trial_ends_at < now:
                should_suspend = True

        elif biz.subscription_status == SubscriptionStatus.ACTIVE:
            if biz.subscription_expires_at and biz.subscription_expires_at < now:
                should_suspend = True

        if not should_suspend:
            skipped_count += 1
            continue

        # ── Suspend this business ──────────────────────────────────────────
        biz.subscription_status = SubscriptionStatus.EXPIRED

        # Disconnect WhatsApp if connected
        if biz.whatsapp_connected and biz.evolution_instance_id:
            try:
                async with httpx.AsyncClient(timeout=10) as client:
                    evo_base = settings.EVOLUTION_API_URL
                    evo_key = settings.EVOLUTION_API_KEY
                    headers = {"apikey": evo_key}
                    inst = biz.evolution_instance_id

                    await client.delete(
                        f"{evo_base}/instance/logout/{inst}", headers=headers
                    )
                    await client.delete(
                        f"{evo_base}/instance/delete/{inst}", headers=headers
                    )

                logger.info(
                    f"[EXPIRY] Disconnected WhatsApp for '{biz.name}'"
                )
            except Exception as e:
                logger.warning(
                    f"[EXPIRY] Could not disconnect '{biz.name}': {e}"
                )

        biz.whatsapp_connected = False
        biz.evolution_instance_id = None
        biz.whatsapp_phone_number_id = None
        biz.whatsapp_business_phone = None
        biz.status = BusinessStatus.SUSPENDED

        suspended_count += 1
        logger.info(
            f"[EXPIRY] Suspended '{biz.name}' — subscription expired"
        )

    await db.flush()
    await db.commit()

    return {
        "checked": len(businesses),
        "suspended": suspended_count,
        "skipped": skipped_count,
        "timestamp": now.isoformat(),
    }