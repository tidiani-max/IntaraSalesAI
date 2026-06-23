"""
backend/app/routes/dashboard.py

Returns different stats depending on business capabilities (has_order / has_booking):
  - has_order only   (products_seller, fnb)         → sell stats  (type: "sell")
  - has_booking only (service_*, health, education,
                      transport, real_estate, events,
                      travel_packages)               → service stats (type: "service")
  - has_order + has_booking                          → combined stats (type: "combined")
  - neither          (custom, info bots)             → messages only  (type: "custom")

The capability flags (has_order / has_booking) are resolved here the same way the
frontend resolves them — from the business_type — so the dashboard stays in sync
with the nav even before the full capability-model backend refactor lands.

v2 — Complaints:
  - /dashboard/analytics now also returns complaint totals, a breakdown by
    category, and the 10 most recent complaints (with customer name/phone
    + photo if any) for the dashboard's complaint summary card.
"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
from sqlalchemy.orm import selectinload
from datetime import datetime, date, timedelta
from typing import Optional

from app.database import get_db
from app.models.business import Business, BusinessType
from app.models.order import Order, OrderItem, OrderStatus
from app.models.message import Message, MessageDirection
from app.models.conversation import Conversation
from app.models.appointment import Appointment, AppointmentStatus
from app.dependencies import get_current_business
from app.models.promotion import Promotion, PromotionStatus as PromoStatus
from app.models.customer import Customer
from app.models.complaint import Complaint, ComplaintStatus

from app.services.capabilities import get_capabilities

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])

PAID_STATUSES = [
    OrderStatus.PAID,
    OrderStatus.PROCESSING,
    OrderStatus.SHIPPED,
    OrderStatus.DELIVERED,
]

# ── Capability helpers (mirrors frontend getNavItems logic) ───────────────────
# These are the source-of-truth sets until the capability-model refactor lands
# a proper capabilities.py. Keep in sync with layout.tsx getNavItems().


def _has_order(business: Business) -> bool:
    """True when this business can take orders."""
    return get_capabilities(business.business_type).has_order

def _has_booking(business: Business) -> bool:
    """True when this business uses appointments/bookings."""
    return get_capabilities(business.business_type).has_booking


# ── Period helpers ────────────────────────────────────────────────────────────

def get_period_start(period: str) -> Optional[datetime]:
    today = date.today()
    if period == "today":
        return datetime.combine(today, datetime.min.time())
    elif period == "week":
        return datetime.combine(today - timedelta(days=7), datetime.min.time())
    elif period == "month":
        return datetime.combine(today - timedelta(days=30), datetime.min.time())
    return None


def with_period(filters: list, period_start, date_col) -> list:
    if period_start:
        return filters + [date_col >= period_start]
    return filters


# ── Shared sub-queries ────────────────────────────────────────────────────────

async def _messages_count(db, business_id, period_start) -> int:
    msg_filters = [
        Conversation.business_id == business_id,
        Message.direction == MessageDirection.INBOUND,
    ]
    if period_start:
        msg_filters.append(Message.created_at >= period_start)
    result = await db.execute(
        select(func.count(Message.id))
        .join(Conversation, Message.conversation_id == Conversation.id)
        .where(and_(*msg_filters))
    )
    return result.scalar() or 0


async def _sell_block(db, business, period_start):
    """Returns the sell-side stats dict (no type key — callers add it)."""
    base = [Order.business_id == business.id]

    orders_count = (await db.execute(
        select(func.count(Order.id)).where(
            and_(*with_period(base, period_start, Order.created_at))
        )
    )).scalar() or 0

    pending_orders = (await db.execute(
        select(func.count(Order.id)).where(
            and_(Order.business_id == business.id, Order.status == OrderStatus.PENDING_PAYMENT)
        )
    )).scalar() or 0

    total_revenue = float((await db.execute(
        select(func.sum(Order.total_amount)).where(
            and_(*with_period(base + [Order.status.in_(PAID_STATUSES)], period_start, Order.created_at))
        )
    )).scalar() or 0)

    unpaid_revenue = float((await db.execute(
        select(func.sum(Order.total_amount)).where(
            and_(*with_period(base + [Order.status == OrderStatus.PENDING_PAYMENT], period_start, Order.created_at))
        )
    )).scalar() or 0)

    top_products_result = await db.execute(
        select(
            OrderItem.product_name,
            func.sum(OrderItem.quantity).label("total_sold"),
            func.sum(OrderItem.subtotal).label("revenue"),
        )
        .join(Order, OrderItem.order_id == Order.id)
        .where(and_(*with_period(base + [Order.status.in_(PAID_STATUSES)], period_start, Order.created_at)))
        .group_by(OrderItem.product_name)
        .order_by(func.sum(OrderItem.quantity).desc())
        .limit(5)
    )
    top_products = [
        {"product_name": row.product_name, "total_sold": int(row.total_sold), "revenue": float(row.revenue)}
        for row in top_products_result.fetchall()
    ]

    return {
        "orders_count":   orders_count,
        "pending_orders": pending_orders,
        "total_revenue":  total_revenue,
        "unpaid_revenue": unpaid_revenue,
        "top_products":   top_products,
    }


async def _service_block(db, business, period_start):
    """Returns the service/appointment-side stats dict (no type key — callers add it)."""
    base = [Appointment.business_id == business.id]

    total_appointments = (await db.execute(
        select(func.count(Appointment.id)).where(
            and_(*with_period(base, period_start, Appointment.created_at))
        )
    )).scalar() or 0

    pending_appointments = (await db.execute(
        select(func.count(Appointment.id)).where(
            and_(Appointment.business_id == business.id, Appointment.status == AppointmentStatus.PENDING)
        )
    )).scalar() or 0

    confirmed_appointments = (await db.execute(
        select(func.count(Appointment.id)).where(
            and_(Appointment.business_id == business.id, Appointment.status == AppointmentStatus.CONFIRMED)
        )
    )).scalar() or 0

    done_appointments = (await db.execute(
        select(func.count(Appointment.id)).where(
            and_(*with_period(base + [Appointment.status == AppointmentStatus.DONE], period_start, Appointment.created_at))
        )
    )).scalar() or 0

    top_services_result = await db.execute(
        select(
            Appointment.service_name,
            func.count(Appointment.id).label("total_bookings"),
        )
        .where(and_(*with_period(base, period_start, Appointment.created_at)))
        .group_by(Appointment.service_name)
        .order_by(func.count(Appointment.id).desc())
        .limit(5)
    )
    top_services = [
        {"service_name": row.service_name, "total_bookings": int(row.total_bookings)}
        for row in top_services_result.fetchall()
    ]

    today_start = datetime.combine(date.today(), datetime.min.time())
    today_end   = datetime.combine(date.today(), datetime.max.time())
    today_appointments = (await db.execute(
        select(func.count(Appointment.id)).where(
            and_(
                Appointment.business_id == business.id,
                Appointment.scheduled_at >= today_start,
                Appointment.scheduled_at <= today_end,
                Appointment.status.in_([AppointmentStatus.CONFIRMED, AppointmentStatus.PENDING]),
            )
        )
    )).scalar() or 0

    return {
        "total_appointments":     total_appointments,
        "pending_appointments":   pending_appointments,
        "confirmed_appointments": confirmed_appointments,
        "done_appointments":      done_appointments,
        "today_appointments":     today_appointments,
        "top_services":           top_services,
    }


# ── Stat assemblers ───────────────────────────────────────────────────────────

async def _sell_stats(db, business, period, period_start):
    sell = await _sell_block(db, business, period_start)
    messages_count = await _messages_count(db, business.id, period_start)
    return {"type": "sell", **sell, "messages_count": messages_count, "period": period}


async def _service_stats(db, business, period, period_start):
    svc = await _service_block(db, business, period_start)
    messages_count = await _messages_count(db, business.id, period_start)
    return {"type": "service", **svc, "messages_count": messages_count, "period": period}


async def _combined_stats(db, business, period, period_start):
    """
    For businesses that have BOTH orders and appointments (e.g. a clinic that
    also sells products, or a transport company that takes bookings AND product
    orders). Returns a merged payload so the frontend can render both panels.
    """
    sell           = await _sell_block(db, business, period_start)
    svc            = await _service_block(db, business, period_start)
    messages_count = await _messages_count(db, business.id, period_start)
    return {
        "type": "combined",
        # ── Sell side ──────────────────────────────────────────────────────
        "orders_count":   sell["orders_count"],
        "pending_orders": sell["pending_orders"],
        "total_revenue":  sell["total_revenue"],
        "unpaid_revenue": sell["unpaid_revenue"],
        "top_products":   sell["top_products"],
        # ── Service side ───────────────────────────────────────────────────
        "total_appointments":     svc["total_appointments"],
        "pending_appointments":   svc["pending_appointments"],
        "confirmed_appointments": svc["confirmed_appointments"],
        "done_appointments":      svc["done_appointments"],
        "today_appointments":     svc["today_appointments"],
        "top_services":           svc["top_services"],
        # ── Shared ─────────────────────────────────────────────────────────
        "messages_count": messages_count,
        "period":         period,
    }


async def _custom_stats(db, business, period, period_start):
    messages_count = await _messages_count(db, business.id, period_start)

    conv_filters = [Conversation.business_id == business.id]
    if period_start:
        conv_filters.append(Conversation.last_message_at >= period_start)
    active_conversations = (await db.execute(
        select(func.count(Conversation.id)).where(and_(*conv_filters))
    )).scalar() or 0

    return {
        "type": "custom",
        "messages_count":      messages_count,
        "active_conversations": active_conversations,
        "period":              period,
    }


# ── Route ─────────────────────────────────────────────────────────────────────

@router.get("/stats")
async def get_dashboard_stats(
    period: str = Query("today"),
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    period_start = get_period_start(period)

    has_order   = _has_order(business)
    has_booking = _has_booking(business)

    if has_order and has_booking:
        return await _combined_stats(db, business, period, period_start)
    elif has_order:
        return await _sell_stats(db, business, period, period_start)
    elif has_booking:
        return await _service_stats(db, business, period, period_start)
    else:
        return await _custom_stats(db, business, period, period_start)


# ── Complaints sub-query (shared by /analytics) ───────────────────────────────

async def _complaints_block(db, business):
    """
    Complaints are universal (every business type can receive them — not
    gated by capabilities.py), so this isn't period-filtered like the rest
    of /stats: it's a standing summary, always shown in /analytics.
    """
    total_complaints = (await db.execute(
        select(func.count(Complaint.id)).where(Complaint.business_id == business.id)
    )).scalar() or 0

    open_complaints = (await db.execute(
        select(func.count(Complaint.id)).where(
            Complaint.business_id == business.id,
            Complaint.status == ComplaintStatus.OPEN,
        )
    )).scalar() or 0

    by_category_result = await db.execute(
        select(Complaint.category, func.count(Complaint.id).label("count"))
        .where(Complaint.business_id == business.id)
        .group_by(Complaint.category)
        .order_by(func.count(Complaint.id).desc())
    )
    complaints_by_category = [
        {"category": row.category.value, "count": int(row.count)}
        for row in by_category_result.fetchall()
    ]

    recent_result = await db.execute(
        select(Complaint)
        .where(Complaint.business_id == business.id)
        .options(selectinload(Complaint.customer))
        .order_by(Complaint.created_at.desc())
        .limit(10)
    )
    recent_complaints = [
        {
            "id": str(c.id),
            "category": c.category.value,
            "description": c.description,
            "image_url": c.image_url,
            "status": c.status.value,
            "customer_name": c.customer.display_name if c.customer else None,
            "customer_phone": c.customer.whatsapp_phone if c.customer else None,
            "created_at": c.created_at.isoformat(),
        }
        for c in recent_result.scalars().all()
    ]

    return {
        "total_complaints": total_complaints,
        "open_complaints": open_complaints,
        "complaints_by_category": complaints_by_category,
        "recent_complaints": recent_complaints,
    }


# ── Analytics ─────────────────────────────────────────────────────────────────

@router.get("/analytics")
async def get_analytics(
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    today = date.today()

    total_customers = (await db.execute(
        select(func.count(Customer.id)).where(Customer.business_id == business.id)
    )).scalar() or 0

    total_messages = (await db.execute(
        select(func.count(Message.id))
        .join(Conversation, Message.conversation_id == Conversation.id)
        .where(Conversation.business_id == business.id)
    )).scalar() or 0

    outbound_messages = (await db.execute(
        select(func.count(Message.id))
        .join(Conversation, Message.conversation_id == Conversation.id)
        .where(
            Conversation.business_id == business.id,
            Message.direction == MessageDirection.OUTBOUND,
        )
    )).scalar() or 0

    total_orders = (await db.execute(
        select(func.count(Order.id)).where(Order.business_id == business.id)
    )).scalar() or 0

    total_revenue = float((await db.execute(
        select(func.sum(Order.total_amount)).where(
            Order.business_id == business.id,
            Order.status.in_(PAID_STATUSES),
        )
    )).scalar() or 0)

    total_appointments = (await db.execute(
        select(func.count(Appointment.id)).where(Appointment.business_id == business.id)
    )).scalar() or 0

    promos_total = (await db.execute(
        select(func.count(Promotion.id)).where(Promotion.business_id == business.id)
    )).scalar() or 0

    promos_sent = (await db.execute(
        select(func.count(Promotion.id)).where(
            Promotion.business_id == business.id,
            Promotion.status == PromoStatus.sent,
        )
    )).scalar() or 0

    daily_messages     = []
    daily_revenue      = []
    daily_appointments = []

    for i in range(6, -1, -1):
        day       = today - timedelta(days=i)
        day_start = datetime.combine(day, datetime.min.time())
        day_end   = datetime.combine(day, datetime.max.time())

        msg_count = (await db.execute(
            select(func.count(Message.id))
            .join(Conversation, Message.conversation_id == Conversation.id)
            .where(
                Conversation.business_id == business.id,
                Message.created_at >= day_start,
                Message.created_at <= day_end,
            )
        )).scalar() or 0

        rev = float((await db.execute(
            select(func.sum(Order.total_amount)).where(
                Order.business_id == business.id,
                Order.status.in_(PAID_STATUSES),
                Order.created_at >= day_start,
                Order.created_at <= day_end,
            )
        )).scalar() or 0)

        appt_count = (await db.execute(
            select(func.count(Appointment.id)).where(
                Appointment.business_id == business.id,
                Appointment.created_at >= day_start,
                Appointment.created_at <= day_end,
            )
        )).scalar() or 0

        label = day.strftime("%d/%m")
        daily_messages.append({"date": label, "messages": msg_count})
        daily_revenue.append({"date": label, "revenue": rev})
        daily_appointments.append({"date": label, "appointments": appt_count})

    ai_rate = round((outbound_messages / total_messages * 100)) if total_messages > 0 else 0

    top_customers_result = await db.execute(
        select(
            Customer.id,
            Customer.display_name,
            Customer.whatsapp_phone,
            func.count(Order.id).label("order_count"),
            func.sum(Order.total_amount).label("total_spent"),
        )
        .join(Order, Order.customer_id == Customer.id)
        .where(
            Customer.business_id == business.id,
            Order.status.in_(PAID_STATUSES),
        )
        .group_by(Customer.id, Customer.display_name, Customer.whatsapp_phone)
        .order_by(func.count(Order.id).desc())
        .limit(5)
    )
    top_customers = [
        {
            "id":          str(row.id),
            "name":        row.display_name,
            "phone":       row.whatsapp_phone,
            "order_count": int(row.order_count),
            "total_spent": float(row.total_spent or 0),
        }
        for row in top_customers_result.fetchall()
    ]

    promos_result = await db.execute(
        select(Promotion)
        .where(Promotion.business_id == business.id)
        .order_by(Promotion.created_at.desc())
        .limit(10)
    )
    promos_list = promos_result.scalars().all()
    promotion_performance = []
    for promo in promos_list:
        sent_count = promo.recipient_count or 0
        purchases  = promo.resulted_in_purchase or 0
        conv_rate  = round(purchases / sent_count * 100) if sent_count > 0 and purchases > 0 else None
        promotion_performance.append({
            "id":                   str(promo.id),
            "title":                promo.title,
            "status":               promo.status.value,
            "sent_at":              promo.sent_at.isoformat() if promo.sent_at else None,
            "recipient_count":      sent_count,
            "delivered_count":      promo.delivered_count or 0,
            "resulted_in_purchase": purchases,
            "customers_acquired":   promo.customers_acquired or 0,
            "conversion_rate":      conv_rate,
        })

    complaints = await _complaints_block(db, business)

    return {
        "totals": {
            "customers":         total_customers,
            "messages":          total_messages,
            "outbound_messages": outbound_messages,
            "orders":            total_orders,
            "revenue":           total_revenue,
            "appointments":      total_appointments,
            "ai_rate":           ai_rate,
            "promotions_sent":   promos_sent,
            "promotions_total":  promos_total,
            "complaints":        complaints["total_complaints"],
            "open_complaints":   complaints["open_complaints"],
        },
        "charts": {
            "daily_messages":     daily_messages,
            "daily_revenue":      daily_revenue,
            "daily_appointments": daily_appointments,
        },
        "top_customers":          top_customers,
        "promotion_performance":  promotion_performance,
        "complaints_by_category": complaints["complaints_by_category"],
        "recent_complaints":      complaints["recent_complaints"],
    }