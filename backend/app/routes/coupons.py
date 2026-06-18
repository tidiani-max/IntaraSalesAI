"""
app/routers/coupons.py
Coupon management endpoints (loyalty & referral programs).
"""
import uuid
import string
import random
from datetime import datetime, timezone
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.dependencies import get_current_business
from app.database import get_db
from app.models.coupon import Coupon
from app.models.coupon_redemption import CouponRedemption
from app.models.customer import Customer
from app.models.order import Order
from app.models.business import Business
from app.schemas.coupon import (
    CouponCreate,
    CouponUpdate,
    CouponResponse,
    CouponRedemptionResponse,
    LoyalCustomerResponse,
)

router = APIRouter(prefix="/coupons", tags=["coupons"])


def generate_coupon_code() -> str:
    """Generate a random 8-character alphanumeric coupon code."""
    chars = string.ascii_uppercase + string.digits
    return ''.join(random.choice(chars) for _ in range(8))


@router.post("/", response_model=CouponResponse, status_code=201)
async def create_coupon(
    coupon: CouponCreate,
    db: Session = Depends(get_db),
    current_business: Business = Depends(get_current_business),
):
    """Create a new coupon."""
    # Check if code already exists for this business
    existing = db.query(Coupon).filter(
        Coupon.business_id == current_business.id,
        Coupon.code == coupon.code,
    ).first()

    if existing:
        raise HTTPException(
            status_code=400,
            detail="Coupon code already exists for this business.",
        )

    new_coupon = Coupon(
        id=uuid.uuid4(),
        business_id=current_business.id,
        **coupon.dict(),
    )
    db.add(new_coupon)
    db.commit()
    db.refresh(new_coupon)
    return new_coupon


@router.get("/", response_model=List[CouponResponse])
async def list_coupons(
    db: Session = Depends(get_db),
    current_business: Business = Depends(get_current_business),
):
    """List all coupons for the current business."""
    coupons = db.query(Coupon).filter(
        Coupon.business_id == current_business.id
    ).order_by(Coupon.created_at.desc()).all()
    return coupons


@router.get("/{coupon_id}", response_model=CouponResponse)
async def get_coupon(
    coupon_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_business: Business = Depends(get_current_business),
):
    """Get a specific coupon."""
    coupon = db.query(Coupon).filter(
        Coupon.id == coupon_id,
        Coupon.business_id == current_business.id,
    ).first()

    if not coupon:
        raise HTTPException(status_code=404, detail="Coupon not found.")
    return coupon


@router.patch("/{coupon_id}", response_model=CouponResponse)
async def update_coupon(
    coupon_id: uuid.UUID,
    update: CouponUpdate,
    db: Session = Depends(get_db),
    current_business: Business = Depends(get_current_business),
):
    """Update a coupon."""
    coupon = db.query(Coupon).filter(
        Coupon.id == coupon_id,
        Coupon.business_id == current_business.id,
    ).first()

    if not coupon:
        raise HTTPException(status_code=404, detail="Coupon not found.")

    update_data = update.dict(exclude_unset=True)
    for key, value in update_data.items():
        setattr(coupon, key, value)

    coupon.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(coupon)
    return coupon


@router.delete("/{coupon_id}", status_code=204)
async def delete_coupon(
    coupon_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_business: Business = Depends(get_current_business),
):
    """Delete a coupon."""
    coupon = db.query(Coupon).filter(
        Coupon.id == coupon_id,
        Coupon.business_id == current_business.id,
    ).first()

    if not coupon:
        raise HTTPException(status_code=404, detail="Coupon not found.")

    db.delete(coupon)
    db.commit()


@router.post("/{coupon_id}/generate-code")
async def generate_code(
    coupon_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_business: Business = Depends(get_current_business),
):
    """Generate a random code for a coupon."""
    coupon = db.query(Coupon).filter(
        Coupon.id == coupon_id,
        Coupon.business_id == current_business.id,
    ).first()

    if not coupon:
        raise HTTPException(status_code=404, detail="Coupon not found.")

    new_code = generate_coupon_code()
    
    # Ensure uniqueness
    while db.query(Coupon).filter(
        Coupon.business_id == current_business.id,
        Coupon.code == new_code,
    ).first():
        new_code = generate_coupon_code()

    coupon.code = new_code
    db.commit()
    db.refresh(coupon)
    return {"code": new_code}


@router.post("/{coupon_id}/send")
async def send_coupon_to_customers(
    coupon_id: uuid.UUID,
    customer_ids: List[str],
    db: Session = Depends(get_db),
    current_business: Business = Depends(get_current_business),
):
    """Send coupon to selected customers via WhatsApp."""
    coupon = db.query(Coupon).filter(
        Coupon.id == coupon_id,
        Coupon.business_id == current_business.id,
    ).first()

    if not coupon:
        raise HTTPException(status_code=404, detail="Coupon not found.")

    # Get customers
    customers = db.query(Customer).filter(
        Customer.id.in_(customer_ids),
        Customer.business_id == current_business.id,
    ).all()

    if not customers:
        raise HTTPException(status_code=404, detail="No customers found.")

    # Build message
    message = f"🎉 Kode kupon spesial untuk Anda: *{coupon.code}*\n"
    
    if coupon.discount_type.value == "percentage":
        message += f"Diskon {coupon.discount_value}%"
    else:
        message += f"Diskon Rp {int(coupon.discount_value):,}"

    if coupon.minimum_purchase:
        message += f"\nMinimum pembelian: Rp {int(coupon.minimum_purchase):,}"

    if coupon.expiry_date:
        message += f"\nBerlaku sampai: {coupon.expiry_date.strftime('%d/%m/%Y')}"

    # Note: Actual WhatsApp sending would be handled by message_processor
    # For now, just return success
    return {
        "status": "queued",
        "coupon_code": coupon.code,
        "recipients": len(customers),
        "message": message,
    }


@router.get("/loyal/customers", response_model=List[LoyalCustomerResponse])
async def get_loyal_customers(
    limit: int = 20,
    db: Session = Depends(get_db),
    current_business: Business = Depends(get_current_business),
):
    """Get top loyal customers by order count."""
    loyal_customers = db.query(
        Customer.id,
        Customer.display_name,
        Customer.whatsapp_phone,
        func.count(Order.id).label("order_count"),
    ).join(Order, Customer.id == Order.customer_id).filter(
        Customer.business_id == current_business.id
    ).group_by(Customer.id).order_by(
        func.count(Order.id).desc()
    ).limit(limit).all()

    return [
        LoyalCustomerResponse(
            id=c.id,
            name=c.display_name,
            phone=c.whatsapp_phone,
            order_count=c.order_count,
        )
        for c in loyal_customers
    ]


@router.post("/validate")
async def validate_coupon(
    code: str,
    db: Session = Depends(get_db),
    current_business: Business = Depends(get_current_business),
):
    """Validate a coupon code (used by AI bot during order processing)."""
    coupon = db.query(Coupon).filter(
        Coupon.business_id == current_business.id,
        Coupon.code == code,
        Coupon.is_active == True,
    ).first()

    if not coupon:
        raise HTTPException(
            status_code=404,
            detail="Coupon not found or inactive.",
        )

    # Check expiry
    if coupon.expiry_date and datetime.now(timezone.utc) > coupon.expiry_date:
        raise HTTPException(
            status_code=400,
            detail="Coupon has expired.",
        )

    # Check max uses
    if coupon.max_uses and coupon.times_used >= coupon.max_uses:
        raise HTTPException(
            status_code=400,
            detail="Coupon usage limit reached.",
        )

    return {
        "valid": True,
        "code": coupon.code,
        "discount_type": coupon.discount_type.value,
        "discount_value": coupon.discount_value,
        "minimum_purchase": coupon.minimum_purchase,
    }