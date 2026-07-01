# backend/app/routes/password_reset.py
"""
Password reset routes via WhatsApp OTP.

Flow:
  1. POST /auth/forgot-password      { phone_number }
     → validates existence, sends OTP via Evolution API
  2. POST /auth/verify-reset-otp     { phone_number, otp_code }
     → verifies OTP, returns reset token
  3. POST /auth/reset-password       { phone_number, otp_code, new_password }
     → updates password in DB, marks reset complete
"""
import asyncio
import logging
import random
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
import httpx

from app.database import get_db
from app.models.business import Business
from app.models.password_reset import PasswordReset
from app.schemas.password_reset import (
    ForgotPasswordRequest,
    VerifyResetOTPRequest,
    ResetPasswordRequest,
    PasswordResetResponse,
)
from app.config import settings
from app.services.otp_service import get_clean_phone, _to_e164
from app.routes.auth import (
    hash_password,
    verify_password,
    _normalize_phone,
    _check_rate_limit,
)
from app.redis_client import redis_set, redis_get, redis_delete, redis_incr

router = APIRouter(prefix="/auth", tags=["Password Reset"])
logger = logging.getLogger(__name__)

EVOLUTION_BASE = settings.EVOLUTION_API_URL
EVOLUTION_KEY = settings.EVOLUTION_API_KEY
OTP_EVOLUTION_INSTANCE = settings.OTP_EVOLUTION_INSTANCE or "suguai-otp"

# ── Constants ──────────────────────────────────────────────────────────────────
OTP_TTL_SECONDS = 300  # 5 minutes
MAX_VERIFY_ATTEMPTS = 3
MAX_FORGOT_PASSWORD_REQUESTS = 3  # Per hour


# ── Redis key helpers ─────────────────────────────────────────────────────────
def _reset_otp_key(phone: str) -> str:
    """Redis key for password reset OTP code."""
    return f"reset_otp:code:{get_clean_phone(phone)}"


def _reset_attempts_key(phone: str) -> str:
    """Redis key for OTP verification attempt counter."""
    return f"reset_otp:attempts:{get_clean_phone(phone)}"


def _reset_verified_key(phone: str) -> str:
    """Redis key marking OTP as verified (temporary flag before password update)."""
    return f"reset_otp:verified:{get_clean_phone(phone)}"


# ── OTP generation & storage ──────────────────────────────────────────────────
async def generate_reset_otp(phone: str) -> str:
    """Generate and store password reset OTP in Redis."""
    code = str(random.randint(100_000, 999_999))
    await redis_set(_reset_otp_key(phone), code, ttl_seconds=OTP_TTL_SECONDS)
    await redis_delete(_reset_attempts_key(phone))  # Reset attempt counter
    logger.info(f"[RESET OTP] Generated for {get_clean_phone(phone)}")
    return code


async def verify_reset_otp(phone: str, code: str) -> bool:
    """
    Verify password reset OTP.
    Returns True if valid, False otherwise.
    Tracks attempts and invalidates after MAX_VERIFY_ATTEMPTS.
    """
    stored = await redis_get(_reset_otp_key(phone))
    if not stored:
        logger.warning(f"[RESET OTP] Not found for {get_clean_phone(phone)}")
        return False

    attempts = await redis_incr(_reset_attempts_key(phone), ttl_seconds=OTP_TTL_SECONDS)
    if attempts > MAX_VERIFY_ATTEMPTS:
        await redis_delete(_reset_otp_key(phone))
        await redis_delete(_reset_attempts_key(phone))
        logger.warning(f"[RESET OTP] Max attempts exceeded for {get_clean_phone(phone)}")
        return False

    if stored != code.strip():
        logger.warning(f"[RESET OTP] Wrong code (attempt {attempts}/{MAX_VERIFY_ATTEMPTS})")
        return False

    # ── Success ────────────────────────────────────────────────────────────
    await redis_set(_reset_verified_key(phone), "1", ttl_seconds=600)  # 10 min window
    await redis_delete(_reset_otp_key(phone))
    await redis_delete(_reset_attempts_key(phone))
    logger.info(f"[RESET OTP] Verified for {get_clean_phone(phone)}")
    return True


async def is_reset_otp_verified(phone: str) -> bool:
    """Check if OTP was verified for this phone."""
    val = await redis_get(_reset_verified_key(phone))
    return val == "1"


async def clear_reset_otp(phone: str) -> None:
    """Clean up reset OTP keys after password update."""
    await redis_delete(_reset_otp_key(phone))
    await redis_delete(_reset_attempts_key(phone))
    await redis_delete(_reset_verified_key(phone))


# ── WhatsApp OTP delivery via Evolution API ────────────────────────────────────
def send_reset_otp_whatsapp(phone: str, code: str) -> bool:
    """
    Send password reset OTP via Evolution API WhatsApp.
    Uses the same instance as registration OTP (OTP_EVOLUTION_INSTANCE).
    """
    if not OTP_EVOLUTION_INSTANCE:
        logger.warning(
            f"[RESET OTP] OTP_EVOLUTION_INSTANCE not configured. "
            f"Code for {get_clean_phone(phone)}: {code} (dev fallback)"
        )
        return True

    e164 = _to_e164(phone)
    message = (
    f"👋 *Intarasale AI* — Kode reset Anda:\n\n"
    f"*{code}*\n\n"
    f"⏰ Berlaku selama 5 menit. Jangan bagikan kode ini kepada siapa pun."
)

    logger.info(f"[RESET OTP WhatsApp] Sending to {e164}")

    try:
        with httpx.Client(timeout=15) as client:
            resp = client.post(
                f"{EVOLUTION_BASE}/message/sendText/{OTP_EVOLUTION_INSTANCE}",
                headers={
                    "apikey": EVOLUTION_KEY,
                    "Content-Type": "application/json",
                },
                json={
                    "number": e164,
                    "text": message,
                    "options": {"delay": 1000},
                },
            )

        logger.info(f"[RESET OTP WhatsApp] Status: {resp.status_code}")

        if resp.status_code >= 400:
            logger.error(f"[RESET OTP WhatsApp] Error {resp.status_code}: {resp.text[:200]}")
            return False

        logger.info(f"[RESET OTP WhatsApp] Sent successfully to {e164}")
        return True

    except httpx.RequestError as exc:
        logger.error(f"[RESET OTP WhatsApp] Network error: {exc}")
        return False


# ── Routes ─────────────────────────────────────────────────────────────────────

@router.post("/forgot-password", status_code=200)
async def forgot_password(
    request: Request,
    data: ForgotPasswordRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Step 1: User initiates password reset.
    Validates phone exists explicitly, then sends OTP via WhatsApp.
    """
    phone = _normalize_phone(data.phone_number)
    await _check_rate_limit(
        request,
        f"forgot-password:{phone}",
        max_calls=MAX_FORGOT_PASSWORD_REQUESTS,
        window_seconds=3600,  # 1 hour
    )

    # Check if phone/business exists
    result = await db.execute(select(Business).where(Business.phone_number == phone))
    business = result.scalar_one_or_none()

    # MODIFIED: Throw a 404 Exception explicitly if the account doesn't exist
    if not business:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="This phone number is not registered in our system."
        )

    # Generate and send OTP via Evolution API
    code = await generate_reset_otp(phone)
    sent = await asyncio.to_thread(send_reset_otp_whatsapp, phone, code)

    if not sent:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Impossible d'envoyer l'OTP. Réessayez dans quelques secondes.",
        )

    logger.info(f"[PASSWORD RESET] OTP sent for business {business.id}")

    return {
        "message": "Code de vérification envoyé sur WhatsApp",
        "phone": phone,
    }


@router.post("/verify-reset-otp", status_code=200)
async def verify_reset_otp_route(
    request: Request,
    data: VerifyResetOTPRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Step 2: User verifies the OTP sent to WhatsApp.
    """
    await _check_rate_limit(request, "verify-reset-otp", max_calls=10, window_seconds=600)

    phone = _normalize_phone(data.phone_number)

    # Check if business exists
    result = await db.execute(select(Business).where(Business.phone_number == phone))
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Compte non trouvé")

    # Verify OTP
    if not await verify_reset_otp(phone, data.otp_code):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Code OTP invalide ou expiré")

    logger.info(f"[PASSWORD RESET] OTP verified for {get_clean_phone(phone)}")

    return {
        "message": "Code vérifié avec succès",
        "phone": phone,
        "verified": True,
    }


@router.post("/reset-password", response_model=PasswordResetResponse, status_code=200)
async def reset_password(
    request: Request,
    data: ResetPasswordRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Step 3: User sets new password after OTP verification.
    """
    await _check_rate_limit(request, "reset-password", max_calls=5, window_seconds=60)

    phone = _normalize_phone(data.phone_number)

    # Check OTP was verified
    if not await is_reset_otp_verified(phone):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="OTP non vérifié. Complétez d'abord l'étape de vérification.",
        )

    # Get business
    result = await db.execute(select(Business).where(Business.phone_number == phone))
    business = result.scalar_one_or_none()

    if not business:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Compte non trouvé")

    # Update password
    business.hashed_password = hash_password(data.new_password)
    await db.flush()
    await db.commit()
    await db.refresh(business)

    # Clean up OTP keys
    await clear_reset_otp(phone)

    logger.info(f"[PASSWORD RESET] Password updated for business {business.id}")

    return PasswordResetResponse(
        success=True,
        message="Mot de passe réinitialisé avec succès",
        phone_number=phone,
    )


@router.post("/reset-password-check", status_code=200)
async def check_reset_otp_status(
    request: Request,
    data: ForgotPasswordRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Helper endpoint to check if OTP verification is complete.
    Useful for multi-step forms.
    """
    phone = _normalize_phone(data.phone_number)
    verified = await is_reset_otp_verified(phone)

    return {
        "phone": phone,
        "otp_verified": verified,
}