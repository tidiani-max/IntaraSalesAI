"""
app/routes/coupons.py
Coupon management endpoints (loyalty & referral programs).
"""
import uuid
import string
import random
from datetime import datetime, timezone
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.dependencies import get_current_business
from app.database import get_db
from app.models.coupon import Coupon
from app.models.coupon_redemption import CouponRedemption
from app.models.customer import Customer
from app.models.order import Order
from app.models.business import Business
from app.services import whatsapp_service
from app.schemas.coupon import (
    CouponCreate,
    CouponUpdate,
    CouponResponse,
    CouponRedemptionResponse,
    LoyalCustomerResponse,
)

router = APIRouter(prefix="/coupons", tags=["coupons"])


def _generate_code() -> str:
    chars = string.ascii_uppercase + string.digits
    return "".join(random.choice(chars) for _ in range(8))


# ── Create ────────────────────────────────────────────────────────────────────
@router.post("/", response_model=CouponResponse, status_code=201)
async def create_coupon(
    coupon: CouponCreate,
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    existing = await db.execute(
        select(Coupon).where(
            Coupon.business_id == business.id,
            Coupon.code == coupon.code,
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Coupon code already exists for this business.")

    new_coupon = Coupon(
        id=uuid.uuid4(),
        business_id=business.id,
        **coupon.model_dump(),
    )
    db.add(new_coupon)
    await db.commit()
    await db.refresh(new_coupon)
    return new_coupon


# ── List ──────────────────────────────────────────────────────────────────────
@router.get("/", response_model=List[CouponResponse])
async def list_coupons(
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Coupon)
        .where(Coupon.business_id == business.id)
        .order_by(Coupon.created_at.desc())
    )
    return result.scalars().all()


# ── Loyal customers ───────────────────────────────────────────────────────────
@router.get("/loyal/customers", response_model=List[LoyalCustomerResponse])
async def get_loyal_customers(
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(
            Customer.id,
            Customer.display_name,
            Customer.whatsapp_phone,
            func.count(Order.id).label("order_count"),
        )
        .outerjoin(Order, Customer.id == Order.customer_id)
        .where(
            Customer.business_id == business.id,
            Customer.is_blocked == False,
        )
        .group_by(Customer.id)
        .order_by(func.count(Order.id).desc())
    )
    rows = result.all()
    return [
        LoyalCustomerResponse(
            id=row.id,
            name=row.display_name or "Pelanggan",
            phone=(row.whatsapp_phone or "-").split("@")[0],
            order_count=row.order_count,
        )
        for row in rows
    ]


# ── Validate ──────────────────────────────────────────────────────────────────
@router.post("/validate")
async def validate_coupon(
    code: str,
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Coupon).where(
            Coupon.business_id == business.id,
            Coupon.code == code,
            Coupon.is_active == True,
        )
    )
    coupon = result.scalar_one_or_none()
    if not coupon:
        raise HTTPException(status_code=404, detail="Coupon not found or inactive.")

    if coupon.expiry_date and datetime.now(timezone.utc) > coupon.expiry_date:
        raise HTTPException(status_code=400, detail="Coupon has expired.")

    if coupon.max_uses and coupon.times_used >= coupon.max_uses:
        raise HTTPException(status_code=400, detail="Coupon usage limit reached.")

    return {
        "valid": True,
        "code": coupon.code,
        "discount_type": coupon.discount_type.value,
        "discount_value": coupon.discount_value,
        "minimum_purchase": coupon.minimum_purchase,
    }


# ── Get one ───────────────────────────────────────────────────────────────────
@router.get("/{coupon_id}", response_model=CouponResponse)
async def get_coupon(
    coupon_id: uuid.UUID,
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Coupon).where(
            Coupon.id == coupon_id,
            Coupon.business_id == business.id,
        )
    )
    coupon = result.scalar_one_or_none()
    if not coupon:
        raise HTTPException(status_code=404, detail="Coupon not found.")
    return coupon


# ── Update ────────────────────────────────────────────────────────────────────
@router.patch("/{coupon_id}", response_model=CouponResponse)
async def update_coupon(
    coupon_id: uuid.UUID,
    update: CouponUpdate,
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Coupon).where(
            Coupon.id == coupon_id,
            Coupon.business_id == business.id,
        )
    )
    coupon = result.scalar_one_or_none()
    if not coupon:
        raise HTTPException(status_code=404, detail="Coupon not found.")

    for key, value in update.model_dump(exclude_unset=True).items():
        setattr(coupon, key, value)

    coupon.updated_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(coupon)
    return coupon


# ── Delete ────────────────────────────────────────────────────────────────────
@router.delete("/{coupon_id}", status_code=204)
async def delete_coupon(
    coupon_id: uuid.UUID,
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Coupon).where(
            Coupon.id == coupon_id,
            Coupon.business_id == business.id,
        )
    )
    coupon = result.scalar_one_or_none()
    if not coupon:
        raise HTTPException(status_code=404, detail="Coupon not found.")

    await db.delete(coupon)
    await db.commit()


# ── Send to customers ─────────────────────────────────────────────────────────
# ── Send to customers ─────────────────────────────────────────────────────────
@router.post("/{coupon_id}/send")
async def send_coupon_to_customers(
    coupon_id: uuid.UUID,
    customer_ids: List[str],
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Coupon).where(
            Coupon.id == coupon_id,
            Coupon.business_id == business.id,
        )
    )
    coupon = result.scalar_one_or_none()
    if not coupon:
        raise HTTPException(status_code=404, detail="Coupon not found.")

    if not business.evolution_instance_id:
        raise HTTPException(
            status_code=400,
            detail="WhatsApp belum terhubung. Hubungkan WhatsApp Anda sebelum mengirim kupon.",
        )

    customers_result = await db.execute(
        select(Customer).where(
            Customer.id.in_([uuid.UUID(cid) for cid in customer_ids]),
            Customer.business_id == business.id,
        )
    )
    customers = customers_result.scalars().all()
    if not customers:
        raise HTTPException(status_code=404, detail="No customers found.")

    message = f"🎉 Kode kupon spesial untuk Anda: *{coupon.code}*\n"
    if coupon.discount_type.value == "percentage":
        message += f"Diskon {coupon.discount_value}%"
    else:
        message += f"Diskon Rp {int(coupon.discount_value):,}"

    if coupon.coupon_type.value == "referral" and coupon.referral_threshold:
        message += f"\n👥 Syarat: ajak {coupon.referral_threshold} teman untuk memakai layanan kami"
    if coupon.minimum_purchase:
        message += f"\nMinimum pembelian: Rp {int(coupon.minimum_purchase):,}"
    if coupon.expiry_date:
        message += f"\nBerlaku sampai: {coupon.expiry_date.strftime('%d/%m/%Y')}"

    message += f"\n\n💬 Cara pakai: sebutkan kode *{coupon.code}* saat Anda memesan di chat ini."

    delivered = 0
    for customer in customers:
        resp = await whatsapp_service.send_text_message(
            phone_number_id=business.evolution_instance_id,
            access_token="",
            to=customer.whatsapp_phone,
            text=message,
        )
        if resp is not None and resp.status_code < 400:
            delivered += 1

    return {
        "status": "sent",
        "coupon_code": coupon.code,
        "recipients": len(customers),
        "delivered": delivered,
    }
