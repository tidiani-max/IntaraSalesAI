"""
app/routes/subscription.py
───────────────────────────
Midtrans Snap subscription billing — sandbox mode.

Endpoints:
  POST /subscription/create-transaction
      → Creates a Midtrans Snap transaction for Rp 350.000
      → Returns { snap_token, order_id, client_key }

  POST /subscription/notification
      → Midtrans webhook — called by Midtrans after payment
      → Verifies signature, sets subscription_status = ACTIVE for 30 days

  GET  /subscription/status
      → Returns current subscription info for the logged-in business

  POST /subscription/check-expiry   (internal — called by scheduler)
      → Scans all businesses, suspends expired ones, disconnects WhatsApp
"""
import hashlib
import logging
import uuid
from datetime import datetime, timedelta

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

# ── Midtrans base URLs ─────────────────────────────────────────────────────────
MIDTRANS_SNAP_URL = (
    "https://app.midtrans.com/snap/v1/transactions"
    if settings.MIDTRANS_IS_PRODUCTION
    else "https://app.sandbox.midtrans.com/snap/v1/transactions"
)

MIDTRANS_API_URL = (
    "https://api.midtrans.com/v2"
    if settings.MIDTRANS_IS_PRODUCTION
    else "https://api.sandbox.midtrans.com/v2"
)


def _midtrans_auth() -> str:
    """Basic-auth header value: base64(server_key:)"""
    import base64
    raw = f"{settings.MIDTRANS_SERVER_KEY}:"
    return "Basic " + base64.b64encode(raw.encode()).decode()


def _make_order_id(business_id) -> str:
    """Unique order id per payment attempt: sub-<business_short>-<timestamp>"""
    short = str(business_id)[:8]
    ts    = int(datetime.utcnow().timestamp())
    return f"sub-{short}-{ts}"


def _signature_key(order_id: str, status_code: str, gross_amount: str) -> str:
    """
    Midtrans notification signature verification:
    SHA512(order_id + status_code + gross_amount + server_key)
    """
    raw = f"{order_id}{status_code}{gross_amount}{settings.MIDTRANS_SERVER_KEY}"
    return hashlib.sha512(raw.encode()).hexdigest()


# ── Schemas ────────────────────────────────────────────────────────────────────

class CreateTransactionResponse(BaseModel):
    snap_token: str
    order_id:   str
    client_key: str


# ── Routes ─────────────────────────────────────────────────────────────────────

@router.post("/create-transaction", response_model=CreateTransactionResponse)
async def create_transaction(
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    """
    Creates a Midtrans Snap transaction for the monthly subscription.
    Returns the snap_token the frontend uses to open the payment popup.
    """
    if not settings.MIDTRANS_SERVER_KEY:
        raise HTTPException(
            status_code=503,
            detail="Midtrans belum dikonfigurasi. Hubungi administrator.",
        )

    order_id   = _make_order_id(business.id)
    amount_idr = settings.SUBSCRIPTION_PRICE_IDR

    payload = {
        "transaction_details": {
            "order_id":     order_id,
            "gross_amount": amount_idr,
        },
        "credit_card": {
            "secure": True,
        },
        "item_details": [
            {
                "id":       "monthly-subscription",
                "price":    amount_idr,
                "quantity": 1,
                "name":     "Intara Sales AI — Langganan Bulanan",
            }
        ],
        "customer_details": {
            "first_name": business.name,
            "phone":      business.phone_number,
            **({"email": business.email} if business.email else {}),
        },
        # Midtrans will POST to this URL after payment
        "callbacks": {
            "finish": f"{settings.FRONTEND_URL}/dashboard/settings?payment=done",
        },
    }

    async with httpx.AsyncClient(timeout=15) as client:
        resp = await client.post(
            MIDTRANS_SNAP_URL,
            json=payload,
            headers={
                "Authorization": _midtrans_auth(),
                "Content-Type":  "application/json",
            },
        )

    if resp.status_code not in (200, 201):
        logger.error(f"[MIDTRANS] Snap create failed: {resp.status_code} {resp.text}")
        raise HTTPException(
            status_code=502,
            detail=f"Gagal membuat transaksi Midtrans: {resp.text}",
        )

    data       = resp.json()
    snap_token = data.get("token")
    if not snap_token:
        raise HTTPException(status_code=502, detail="Midtrans tidak mengembalikan token.")

    # Save the pending order_id so we can match the webhook
    business.midtrans_order_id = order_id
    await db.flush()
    await db.commit()

    logger.info(f"[MIDTRANS] Snap token created for '{business.name}': order={order_id}")

    return CreateTransactionResponse(
        snap_token = snap_token,
        order_id   = order_id,
        client_key = settings.MIDTRANS_CLIENT_KEY,
    )


@router.post("/notification")
async def midtrans_notification(request: Request, db: AsyncSession = Depends(get_db)):
    """
    Midtrans payment notification webhook.
    Midtrans POSTs here after any payment event.
    We verify the signature then activate/expire the subscription.
    """
    body = await request.json()
    logger.info(f"[MIDTRANS] Notification received: {body}")

    order_id        = body.get("order_id", "")
    status_code     = body.get("status_code", "")
    gross_amount    = body.get("gross_amount", "")
    transaction_status = body.get("transaction_status", "")
    fraud_status    = body.get("fraud_status", "")
    signature_key   = body.get("signature_key", "")

    # ── Verify signature ───────────────────────────────────────────────────
    expected = _signature_key(order_id, status_code, gross_amount)
    if signature_key != expected:
        logger.warning(f"[MIDTRANS] Invalid signature for order {order_id}")
        raise HTTPException(status_code=400, detail="Invalid signature")

    # ── Find the business by midtrans_order_id ─────────────────────────────
    result = await db.execute(
        select(Business).where(Business.midtrans_order_id == order_id)
    )
    business = result.scalar_one_or_none()
    if not business:
        logger.warning(f"[MIDTRANS] No business found for order {order_id}")
        # Return 200 so Midtrans doesn't keep retrying
        return {"status": "ignored", "reason": "business not found"}

    now = datetime.utcnow()

    # ── Payment success ────────────────────────────────────────────────────
    payment_success = (
        transaction_status in ("capture", "settlement")
        and fraud_status in ("accept", "")
    ) or transaction_status == "settlement"

    if payment_success:
        # Extend 30 days from now (or from current expiry if still active)
        base = business.subscription_expires_at
        if base and base > now:
            new_expiry = base + timedelta(days=30)
        else:
            new_expiry = now + timedelta(days=30)

        business.subscription_status      = SubscriptionStatus.ACTIVE
        business.subscription_expires_at  = new_expiry
        # Re-enable AI / business if it was suspended
        business.is_active = True
        await db.flush()
        await db.commit()
        logger.info(
            f"[MIDTRANS] ✅ Payment confirmed for '{business.name}' "
            f"— subscription active until {new_expiry.date()}"
        )
        return {"status": "ok", "subscription_until": str(new_expiry.date())}

    # ── Payment pending (e.g. bank transfer) ──────────────────────────────
    if transaction_status in ("pending",):
        logger.info(f"[MIDTRANS] Payment pending for order {order_id}")
        return {"status": "pending"}

    # ── Payment failed / cancelled / expired ──────────────────────────────
    if transaction_status in ("deny", "cancel", "expire", "failure"):
        logger.info(f"[MIDTRANS] Payment failed/cancelled for order {order_id}: {transaction_status}")
        # Don't immediately suspend — let the scheduler handle it when trial/sub expires
        return {"status": "failed", "transaction_status": transaction_status}

    return {"status": "unhandled", "transaction_status": transaction_status}


@router.get("/status")
async def get_subscription_status(business: Business = Depends(get_current_business)):
    """
    Returns the subscription status for the current business.
    Frontend uses this to show the trial banner and subscription card.
    """
    now = datetime.utcnow()

    # Calculate days remaining
    days_remaining = None
    if business.subscription_status == SubscriptionStatus.TRIAL and business.trial_ends_at:
        delta = business.trial_ends_at - now
        days_remaining = max(0, delta.days)
    elif business.subscription_status == SubscriptionStatus.ACTIVE and business.subscription_expires_at:
        delta = business.subscription_expires_at - now
        days_remaining = max(0, delta.days)

    is_expired = (
        business.subscription_status in (SubscriptionStatus.EXPIRED, SubscriptionStatus.SUSPENDED)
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
        "subscription_status":    business.subscription_status,
        "trial_ends_at":          business.trial_ends_at.isoformat() if business.trial_ends_at else None,
        "subscription_expires_at": business.subscription_expires_at.isoformat() if business.subscription_expires_at else None,
        "days_remaining":         days_remaining,
        "is_expired":             is_expired,
        "price_idr":              settings.SUBSCRIPTION_PRICE_IDR,
        "whatsapp_connected":     business.whatsapp_connected,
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

    now = datetime.utcnow()
    result = await db.execute(select(Business))
    businesses = result.scalars().all()

    suspended_count = 0
    skipped_count   = 0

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
                    evo_key  = settings.EVOLUTION_API_KEY
                    headers  = {"apikey": evo_key}
                    inst     = biz.evolution_instance_id

                    await client.delete(f"{evo_base}/instance/logout/{inst}",  headers=headers)
                    await client.delete(f"{evo_base}/instance/delete/{inst}",  headers=headers)

                logger.info(f"[EXPIRY] Disconnected WhatsApp for '{biz.name}'")
            except Exception as e:
                logger.warning(f"[EXPIRY] Could not disconnect '{biz.name}': {e}")

        biz.whatsapp_connected       = False
        biz.evolution_instance_id    = None
        biz.whatsapp_phone_number_id = None
        biz.whatsapp_business_phone  = None
        biz.status                   = BusinessStatus.SUSPENDED

        suspended_count += 1
        logger.info(f"[EXPIRY] Suspended '{biz.name}' — subscription expired")

    await db.flush()
    await db.commit()

    return {
        "checked":   len(businesses),
        "suspended": suspended_count,
        "skipped":   skipped_count,
        "timestamp": now.isoformat(),
    }