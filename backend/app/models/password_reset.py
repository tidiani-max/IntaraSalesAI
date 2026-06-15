# backend/app/models/password_reset.py
"""
Password reset tracking model.
Integrates with Evolution API for WhatsApp OTP delivery.
"""
import uuid
from datetime import datetime, timedelta
from sqlalchemy import Column, String, DateTime, Boolean, Integer, ForeignKey, UUID, Enum
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
import enum

from app.database import Base


class PasswordReset(Base):
    """Track password reset requests with OTP verification."""
    __tablename__ = "password_resets"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    business_id: Mapped[uuid.UUID] = mapped_column(PG_UUID(as_uuid=True), ForeignKey("businesses.id"), nullable=False)
    phone_number: Mapped[str] = mapped_column(String(20), nullable=False)
    otp_code: Mapped[str] = mapped_column(String(6), nullable=False)
    otp_verified: Mapped[bool] = mapped_column(Boolean, default=False)
    
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    expires_at: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    verified_at: Mapped[datetime] = mapped_column(DateTime, nullable=True)
    
    verification_attempts: Mapped[int] = mapped_column(Integer, default=0)
    
    is_completed: Mapped[bool] = mapped_column(Boolean, default=False)
    completed_at: Mapped[datetime] = mapped_column(DateTime, nullable=True)
    
    # Relationship
    business = relationship("Business", back_populates="password_resets")

    MAX_ATTEMPTS = 3

    def is_otp_expired(self) -> bool:
        return datetime.utcnow() > self.expires_at

    def is_valid(self) -> bool:
        """Check if reset request is still valid and can verify OTP."""
        return (
            not self.otp_verified 
            and not self.is_otp_expired() 
            and self.verification_attempts < self.MAX_ATTEMPTS
            and not self.is_completed
        )

    @staticmethod
    def create(
        business_id: str, 
        phone_number: str, 
        otp_code: str,
        otp_expiry_minutes: int = 10
    ) -> "PasswordReset":
        """Factory method."""
        return PasswordReset(
            business_id=business_id,
            phone_number=phone_number,
            otp_code=otp_code,
            expires_at=datetime.utcnow() + timedelta(minutes=otp_expiry_minutes)
        )