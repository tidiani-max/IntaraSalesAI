"""
──────────────────────────────────────────────────────────────────────────────
app/config.py
──────────────────────────────────────────────────────────────────────────────
Application settings loaded from environment variables / .env file.

MIGRATION NOTE: Changed from Midtrans to Payment Bridge
  - MIDTRANS_* → PAYMENT_BRIDGE_*
  - Authentication changed from Server Key to Product Code + API Key
  - Webhook signature verification changed to X-Bridge-Signature
"""
from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    # ===============================
    # DATABASE
    # ===============================
    DATABASE_URL: str
    SYNC_DATABASE_URL: str

    # ===============================
    # REDIS
    # ===============================
    REDIS_URL: str = "redis://localhost:6379/0"

    # ===============================
    # SECURITY
    # ===============================
    SECRET_KEY: str
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440   # 24 hours
    ENCRYPTION_KEY: str

    # ===============================
    # ENVIRONMENT
    # ===============================
    ENVIRONMENT: str = "development"

    # ===============================
    # APP URLS
    # ===============================
    BACKEND_URL: str = ""
    FRONTEND_URL: str = ""
    WEBHOOK_INTERNAL_URL: str = "http://whatsapp-backend:8000"

    # ===============================
    # META / WHATSAPP (legacy)
    # ===============================
    META_APP_ID: str = ""
    META_APP_SECRET: str = ""
    META_VERIFY_TOKEN: str = ""
    WHATSAPP_PHONE_NUMBER_ID: str = ""
    WHATSAPP_ACCESS_TOKEN: str = ""

    # ===============================
    # EVOLUTION API
    # ===============================
    EVOLUTION_API_URL: str = ""
    EVOLUTION_API_KEY: str = ""

    # ===============================
    # TWILIO (sandbox testing)
    # ===============================
    TWILIO_ACCOUNT_SID: str = ""
    TWILIO_AUTH_TOKEN: str = ""
    TWILIO_WHATSAPP_NUMBER: str = ""

    # ===============================
    # AI PROVIDER
    # ===============================
    ANTHROPIC_API_KEY: str = ""

    # ===============================
    # OTP SENDER (DBuddyZ)
    # ===============================
    DBUDDYZ_TOKEN: str = ""

    # ===============================
    # TTS (Djelia)
    # ===============================
    DJELIA_API_KEY: str = ""

    # ===============================
    # ADMIN
    # ===============================
    ADMIN_SECRET_KEY: str = "suguai-admin-change-me"

    # ===============================
    # OTP WhatsApp Instance
    # ===============================
    OTP_EVOLUTION_INSTANCE: str = ""

    # ===============================
    # PAYMENT BRIDGE (Replaces Midtrans)
    # ===============================
    PAYMENT_BRIDGE_API_URL: str = "https://paymentbridge.intaraai.com"
    PAYMENT_BRIDGE_PRODUCT_CODE: str = ""      # Provided by Payment Bridge
    PAYMENT_BRIDGE_API_KEY: str = ""           # Provided by Payment Bridge
    PAYMENT_BRIDGE_WEBHOOK_SECRET: bytes = b""  # Webhook signature verification key
    PAYMENT_BRIDGE_GATEWAY_ID: str = ""        # Your gateway ID from Payment Bridge

    # ===============================
    # SUBSCRIPTION
    # ===============================
    SUBSCRIPTION_PRICE_IDR: int = 350000   # Rp 350.000 / month
    SUBSCRIPTION_TRIAL_DAYS: int = 7

    # ===============================
    # CLOUDINARY
    # ===============================
    CLOUDINARY_CLOUD_NAME: str = ""
    CLOUDINARY_API_KEY:    str = ""
    CLOUDINARY_API_SECRET: str = ""

    class Config:
        env_file = ".env"
        case_sensitive = True
        extra = "ignore"

    def __init__(self, **data):
        super().__init__(**data)
        # Convert PAYMENT_BRIDGE_WEBHOOK_SECRET to bytes if it's a string
        if isinstance(self.PAYMENT_BRIDGE_WEBHOOK_SECRET, str):
            self.PAYMENT_BRIDGE_WEBHOOK_SECRET = self.PAYMENT_BRIDGE_WEBHOOK_SECRET.encode()


@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()