"""
backend/app/services/promotion_sync_service.py
IntaraSales.ai — NEW FILE

Promotion → Live Price Sync

When a business owner activates a promotion (by calling POST /promotions/{id}/send),
this service:

  1. Finds all PENDING_PAYMENT orders for the promoted product.
  2. Recalculates each order's total_amount and per-item unit_price.
  3. Writes an AuditLog row for every price change.
  4. Leaves PAID / DP_PAID / PROCESSING / SHIPPED / DELIVERED / CANCELLED
     orders completely untouched.

Usage — call from the promotions route AFTER _broadcast() is scheduled:

    from app.services.promotion_sync_service import sync_promotion_prices
    await sync_promotion_prices(db, promo, business)

It is intentionally synchronous with the request (not a background task)
because the price update must be committed BEFORE the broadcast fires so
that any customer who replies to the broadcast immediately gets the right
price.  The operation touches only a bounded set of rows (pending orders
for one product) so it is fast.
"""
import json
import logging
import uuid
from decimal import Decimal
from datetime import datetime

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.models.order import Order, OrderItem, OrderStatus
from app.models.product import Product
from app.models.promotion import Promotion
from app.models.audit_log import AuditLog, AuditEventType
from app.models.business import Business

logger = logging.getLogger(__name__)

# Statuses that are LOCKED — never reprice these
_LOCKED_STATUSES = {
    OrderStatus.PAID,
    OrderStatus.DP_PAID,
    OrderStatus.PROCESSING,
    OrderStatus.SHIPPED,
    OrderStatus.DELIVERED,
    OrderStatus.CANCELLED,
}

# The only status where repricing is allowed
_REPRICEABLE_STATUSES = {OrderStatus.PENDING_PAYMENT}


async def sync_promotion_prices(
    db: AsyncSession,
    promotion: Promotion,
    business: Business,
) -> dict:
    """
    Reprice all PENDING_PAYMENT orders for the product covered by `promotion`.

    Returns a summary dict:
        {
            "orders_updated": int,
            "orders_skipped": int,
            "total_discount_applied": float,
        }
    """
    if not promotion.product_id or not promotion.discount_amount:
        logger.info(
            f"[PROMO SYNC] Promotion {promotion.id} has no product_id or "
            f"discount_amount — skipping price sync"
        )
        return {"orders_updated": 0, "orders_skipped": 0, "total_discount_applied": 0.0}

    discount = Decimal(str(promotion.discount_amount))

    # Load pending orders that contain the promoted product
    result = await db.execute(
        select(Order)
        .where(
            Order.business_id == business.id,
            Order.status == OrderStatus.PENDING_PAYMENT,
        )
        .options(selectinload(Order.items))
    )
    pending_orders = result.scalars().all()

    updated = 0
    skipped = 0
    total_discount = Decimal("0")

    for order in pending_orders:
        # Check if this order contains the promoted product
        affected_items = [
            item for item in order.items
            if item.product_id == promotion.product_id
        ]
        if not affected_items:
            skipped += 1
            continue

        old_total = order.total_amount

        for item in affected_items:
            old_unit_price = item.unit_price
            new_unit_price = max(Decimal("0"), old_unit_price - discount)
            price_delta    = old_unit_price - new_unit_price

            item.unit_price = new_unit_price
            item.subtotal   = new_unit_price * item.quantity
            total_discount += price_delta * item.quantity

            logger.info(
                f"[PROMO SYNC] Order {order.order_number}: "
                f"{item.product_name} unit_price "
                f"Rp {float(old_unit_price):,.0f} → Rp {float(new_unit_price):,.0f}"
            )

        # Recalculate order total from items
        new_total = sum(i.subtotal for i in order.items)
        order.total_amount      = new_total
        order.promotion_id      = promotion.id
        order.promotion_discount = discount

        # Audit log — price change
        log = AuditLog(
            id=uuid.uuid4(),
            business_id=business.id,
            event_type=AuditEventType.PRICE_CHANGED,
            entity_type="order",
            entity_id=str(order.id),
            old_value=json.dumps({"total_amount": float(old_total)}),
            new_value=json.dumps({"total_amount": float(new_total)}),
            description=(
                f"Harga pesanan #{order.order_number} diperbarui karena promosi "
                f"'{promotion.title}'. "
                f"Total: Rp {float(old_total):,.0f} → Rp {float(new_total):,.0f}."
            ),
            actor="system:promotion_sync",
        )
        db.add(log)
        updated += 1

    # Also log a promotion_applied event at the promotion level
    if updated > 0:
        promo_log = AuditLog(
            id=uuid.uuid4(),
            business_id=business.id,
            event_type=AuditEventType.PROMOTION_APPLIED,
            entity_type="promotion",
            entity_id=str(promotion.id),
            description=(
                f"Promosi '{promotion.title}' diterapkan ke {updated} pesanan pending. "
                f"Total diskon: Rp {float(total_discount):,.0f}."
            ),
            actor="system:promotion_sync",
        )
        db.add(promo_log)

    await db.flush()

    logger.info(
        f"[PROMO SYNC] Done — promotion={promotion.id} "
        f"updated={updated} skipped={skipped} "
        f"total_discount=Rp {float(total_discount):,.0f}"
    )

    return {
        "orders_updated":          updated,
        "orders_skipped":          skipped,
        "total_discount_applied":  float(total_discount),
    }


async def sync_promotion_expiry(
    db: AsyncSession,
    promotion: Promotion,
    business: Business,
) -> int:
    """
    Called when a promotion expires (by the scheduler or manually).
    Restores original prices for any PENDING_PAYMENT orders that still
    carry this promotion's discount.

    Returns number of orders restored.
    """
    if not promotion.product_id or not promotion.discount_amount:
        return 0

    discount = Decimal(str(promotion.discount_amount))

    result = await db.execute(
        select(Order)
        .where(
            Order.business_id == business.id,
            Order.promotion_id == promotion.id,
            Order.status == OrderStatus.PENDING_PAYMENT,
        )
        .options(selectinload(Order.items))
    )
    orders = result.scalars().all()

    restored = 0
    for order in orders:
        old_total = order.total_amount

        for item in order.items:
            if item.product_id == promotion.product_id:
                # Restore: add the discount back
                item.unit_price = item.unit_price + discount
                item.subtotal   = item.unit_price * item.quantity

        new_total = sum(i.subtotal for i in order.items)
        order.total_amount       = new_total
        order.promotion_id       = None
        order.promotion_discount = None

        log = AuditLog(
            id=uuid.uuid4(),
            business_id=business.id,
            event_type=AuditEventType.PROMOTION_EXPIRED,
            entity_type="order",
            entity_id=str(order.id),
            old_value=json.dumps({"total_amount": float(old_total)}),
            new_value=json.dumps({"total_amount": float(new_total)}),
            description=(
                f"Promosi '{promotion.title}' kadaluarsa — harga pesanan "
                f"#{order.order_number} dikembalikan ke normal."
            ),
            actor="system:promotion_expiry",
        )
        db.add(log)
        restored += 1

    if restored:
        await db.flush()
    logger.info(f"[PROMO EXPIRY] Restored {restored} orders for promotion {promotion.id}")
    return restored