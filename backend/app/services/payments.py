from datetime import datetime, timedelta, timezone
from uuid import uuid4

import razorpay
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.models import Payment, Subscription

settings = get_settings()


def get_price_paise(db: Session) -> int:
    from app.models import AppSetting

    row = db.scalar(select(AppSetting).where(AppSetting.key == "premium_price_paise"))
    if row:
        return int(row.value)
    return settings.effective_premium_price_paise


def is_premium(db: Session, user_id: int) -> bool:
    now = datetime.now(timezone.utc)
    sub = db.scalar(
        select(Subscription)
        .where(
            Subscription.user_id == user_id,
            Subscription.status == "active",
            Subscription.end_date >= now,
        )
        .order_by(Subscription.id.desc())
    )
    return sub is not None


def create_order(db: Session, user_id: int) -> dict:
    amount = get_price_paise(db)
    order_id = f"order_{uuid4().hex[:18]}"
    gateway_order = {"id": order_id, "amount": amount, "currency": "INR"}

    if settings.razorpay_key_id and settings.razorpay_key_secret and not settings.payment_test_mode:
        client = razorpay.Client(auth=(settings.razorpay_key_id, settings.razorpay_key_secret))
        gateway_order = client.order.create(
            {"amount": amount, "currency": "INR", "payment_capture": 1, "notes": {"user_id": str(user_id)}}
        )
        order_id = gateway_order["id"]

    payment = Payment(
        user_id=user_id,
        gateway="razorpay",
        order_id=order_id,
        amount=amount,
        status="created",
    )
    db.add(payment)
    db.commit()
    return {
        "order_id": order_id,
        "amount": amount,
        "currency": "INR",
        "key_id": settings.razorpay_key_id or "rzp_test_demo",
        "test_mode": settings.payment_test_mode or not settings.razorpay_key_secret,
        "plan": settings.premium_plan_name,
        "season": settings.premium_season_label,
    }


def verify_and_activate(
    db: Session,
    user_id: int,
    order_id: str,
    payment_id: str | None,
    signature: str | None,
) -> Subscription:
    payment = db.scalar(select(Payment).where(Payment.order_id == order_id, Payment.user_id == user_id))
    if not payment:
        raise ValueError("Order not found")
    if payment.status == "captured":
        sub = db.scalar(
            select(Subscription).where(Subscription.user_id == user_id).order_by(Subscription.id.desc())
        )
        if sub:
            return sub

    verified = False
    test_mode = settings.payment_test_mode or not (settings.razorpay_key_id and settings.razorpay_key_secret)

    if test_mode:
        # Server-side test verification: order must exist in DB; frontend success is never trusted alone.
        verified = payment.status in {"created", "attempted"}
    else:
        if not payment_id or not signature:
            raise ValueError("Missing payment signature")
        client = razorpay.Client(auth=(settings.razorpay_key_id, settings.razorpay_key_secret))
        client.utility.verify_payment_signature(
            {
                "razorpay_order_id": order_id,
                "razorpay_payment_id": payment_id,
                "razorpay_signature": signature,
            }
        )
        fetched = client.payment.fetch(payment_id)
        if fetched.get("status") not in {"captured", "authorized"}:
            payment.status = "failed"
            db.commit()
            raise ValueError("Payment not captured at gateway")
        verified = True

    if not verified:
        payment.status = "failed"
        db.commit()
        raise ValueError("Payment verification failed")

    payment.status = "captured"
    payment.payment_id = payment_id or f"pay_test_{uuid4().hex[:12]}"
    payment.purchased_at = datetime.now(timezone.utc)
    payment.raw_payload = {"test_mode": test_mode}

    sub = Subscription(
        user_id=user_id,
        plan=settings.premium_plan_name,
        status="active",
        start_date=datetime.now(timezone.utc),
        end_date=datetime.now(timezone.utc) + timedelta(days=365),
    )
    db.add(sub)
    db.commit()
    db.refresh(sub)
    return sub
