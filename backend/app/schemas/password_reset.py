"""
app/schemas/password_reset.py — FIXED VERSION
──────────────────────────────────────────────
Pydantic schemas for forgot password flow.

Three-step process:
  1. ForgotPasswordRequest → send OTP via WhatsApp
  2. VerifyResetOTPRequest → verify OTP code
  3. ResetPasswordRequest → set new password
"""
from pydantic import BaseModel, Field
from typing import Optional


class ForgotPasswordRequest(BaseModel):
    """
    Step 1: User requests password reset with phone number.
    
    Backend will:
      - Check if phone exists in database
      - If not exists: return 404 "This phone number does not have account"
      - If exists: send OTP via admin's WhatsApp instance
    """
    phone_number: str = Field(
        ...,
        description="Phone number linked to account (e.g., +6281234567890)",
        example="+6281234567890"
    )


class ForgotPasswordResponse(BaseModel):
    """Response after OTP sent successfully."""
    message: str
    phone: str
    phone_masked: str  # Masked version for UI (e.g., "+62812****890")


class VerifyResetOTPRequest(BaseModel):
    """
    Step 2: User verifies the OTP sent to their WhatsApp.
    
    The OTP was sent to the user's phone via the admin's
    connected WhatsApp instance (OTP_EVOLUTION_INSTANCE).
    """
    phone_number: str = Field(
        ...,
        description="Phone number",
        example="+6281234567890"
    )
    code: str = Field(
        ...,
        min_length=6,
        max_length=6,
        description="6-digit OTP code received via WhatsApp",
        example="123456"
    )


class VerifyResetOTPResponse(BaseModel):
    """Response after OTP verification."""
    message: str
    phone: str
    verified: bool = True


class ResetPasswordRequest(BaseModel):
    """
    Step 3: User sets new password after OTP verification.
    
    Requires:
      - phone_number: The account's phone number
      - otp_code: The 6-digit code (for verification)
      - new_password: New password (min 8 chars)
      - new_password_confirm: Confirm new password (must match)
    """
    phone_number: str = Field(
        ...,
        description="Phone number",
        example="+6281234567890"
    )
    otp_code: str = Field(
        ...,
        min_length=6,
        max_length=6,
        description="6-digit OTP (for verification)",
        example="123456"
    )
    new_password: str = Field(
        ...,
        min_length=8,
        description="New password (min 8 characters)",
        example="NewPassword123"
    )
    new_password_confirm: str = Field(
        ...,
        min_length=8,
        description="Confirm new password (must match)",
        example="NewPassword123"
    )


class PasswordResetResponse(BaseModel):
    """Response confirming password reset success."""
    success: bool = True
    message: str
    phone_number: Optional[str] = None