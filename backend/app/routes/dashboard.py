"""
backend/app/routes/dashboard.py

Returns different stats depending on business_type:
  - products_seller / fnb          → orders, revenue, top products
  - education / health / transport
    / real_estate / events
    / service_information          → appointments, upcoming, done count
  - custom                         → messages only
"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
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

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])

PAID_STATUSES = [
    OrderStatus.PAID,
    OrderStatus.PROCESSING,
    OrderStatus.SHIPPED,
    OrderStatus.DELIVERED,
]

SELL_TYPES = {BusinessType.PRODUCTS_SELLER, BusinessType.FNB}
SERVICE_TYPES = {
    BusinessType.SERVICE_INFORMATION,
    BusinessType.EDUCATION,
    BusinessType.HEALTH,
    BusinessType.TRANSPORT,
    BusinessType.REAL_ESTATE,
    BusinessType.EVENTS,
}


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


async def _sell_stats(db, business, period, period_start):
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

    messages_count = await _messages_count(db, business.id, period_start)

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
        "type": "sell",
        "orders_count": orders_count,
        "pending_orders": pending_orders,
        "total_revenue": total_revenue,
        "unpaid_revenue": unpaid_revenue,
        "messages_count": messages_count,
        "top_products": top_products,
        "period": period,
    }


async def _service_stats(db, business, period, period_start):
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

    messages_count = await _messages_count(db, business.id, period_start)

    return {
        "type": "service",
        "total_appointments": total_appointments,
        "pending_appointments": pending_appointments,
        "confirmed_appointments": confirmed_appointments,
        "done_appointments": done_appointments,
        "today_appointments": today_appointments,
        "top_services": top_services,
        "messages_count": messages_count,
        "period": period,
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
        "messages_count": messages_count,
        "active_conversations": active_conversations,
        "period": period,
    }


@router.get("/stats")
async def get_dashboard_stats(
    period: str = Query("today"),
    business: Business = Depends(get_current_business),
    db: AsyncSession = Depends(get_db),
):
    period_start = get_period_start(period)

    if business.business_type in SELL_TYPES:
        return await _sell_stats(db, business, period, period_start)
    elif business.business_type in SERVICE_TYPES:
        return await _service_stats(db, business, period, period_start)
    else:
        return await _custom_stats(db, business, period, period_start)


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

    return {
        "totals": {
            "customers":          total_customers,
            "messages":           total_messages,
            "outbound_messages":  outbound_messages,
            "orders":             total_orders,
            "revenue":            total_revenue,
            "appointments":       total_appointments,
            "ai_rate":            ai_rate,
            "promotions_sent":    promos_sent,
            "promotions_total":   promos_total,
        },
        "charts": {
            "daily_messages":     daily_messages,
            "daily_revenue":      daily_revenue,
            "daily_appointments": daily_appointments,
        },
    }