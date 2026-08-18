from datetime import datetime, timedelta, timezone
import hashlib
import logging
import secrets

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.models import OtpChallenge, User
from app.security import hash_otp, verify_otp

logger = logging.getLogger("capai.otp")
settings = get_settings()


def normalize_mobile(mobile: str) -> str:
    digits = "".join(ch for ch in mobile if ch.isdigit())
    if len(digits) == 12 and digits.startswith("91"):
        digits = digits[2:]
    if len(digits) != 10:
        raise ValueError("Enter a valid 10-digit Indian mobile number")
    return digits


def _aware(dt: datetime | None) -> datetime | None:
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt


def next_public_id(db: Session) -> str:
    count = db.scalar(select(func.count()).select_from(User)) or 0
    return f"CAPAI-{count + 1:06d}"


def send_sms(mobile: str, code: str) -> None:
    if settings.sms_provider == "none" or settings.otp_test_enabled:
        logger.info("TEST MODE OTP for %s: not logged in production. Provider=%s", mobile[-4:], settings.sms_provider)
        return
    if settings.sms_provider == "twilio":
        # Production hook — credentials from env, never hardcoded OTP.
        from twilio.rest import Client  # type: ignore

        client = Client(settings.twilio_account_sid, settings.twilio_auth_token)
        client.messages.create(
            body=f"CAP AI OTP: {code}. Valid for {settings.otp_ttl_seconds // 60} minutes.",
            from_=settings.twilio_from_number,
            to=f"+91{mobile}",
        )
        return
    raise RuntimeError(f"Unsupported SMS provider: {settings.sms_provider}")


def issue_otp(db: Session, mobile: str) -> dict:
    mobile = normalize_mobile(mobile)
    hour_ago = datetime.now(timezone.utc) - timedelta(hours=1)
    recent_rows = db.scalars(select(OtpChallenge).where(OtpChallenge.mobile == mobile)).all()
    recent = 0
    for row in recent_rows:
        created = _aware(row.created_at)
        if created and created >= hour_ago:
            recent += 1
    if recent >= settings.otp_rate_limit_per_hour:
        raise ValueError("Too many OTP requests. Please wait before retrying.")

    if settings.otp_test_enabled:
        code = settings.otp_test_code
    else:
        if settings.is_production and settings.sms_provider == "none":
            raise ValueError("OTP SMS provider is not configured.")
        code = f"{secrets.randbelow(1_000_000):06d}"

    challenge = OtpChallenge(
        mobile=mobile,
        code_hash=hash_otp(code),
        expires_at=datetime.now(timezone.utc) + timedelta(seconds=settings.otp_ttl_seconds),
    )
    db.add(challenge)
    db.commit()
    send_sms(mobile, code)
    return {
        "mobile": mobile,
        "ttl_seconds": settings.otp_ttl_seconds,
        "test_mode": settings.otp_test_enabled,
        "dev_otp": code if settings.otp_test_enabled else None,
        "message": "OTP sent" if not settings.otp_test_enabled else "TEST MODE: use the development OTP. Never hard-code OTP in production.",
    }


def verify_and_login(db: Session, mobile: str, code: str, consent: bool) -> User:
    mobile = normalize_mobile(mobile)
    challenge = db.scalar(
        select(OtpChallenge)
        .where(OtpChallenge.mobile == mobile, OtpChallenge.consumed.is_(False))
        .order_by(OtpChallenge.id.desc())
    )
    if not challenge:
        raise ValueError("No OTP found. Please request a new code.")
    if _aware(challenge.expires_at) < datetime.now(timezone.utc):
        raise ValueError("OTP expired. Please resend.")
    if challenge.attempts >= 5:
        raise ValueError("Too many incorrect attempts. Request a new OTP.")
    challenge.attempts += 1
    if not verify_otp(code, challenge.code_hash):
        db.commit()
        raise ValueError("Incorrect OTP.")
    challenge.consumed = True

    user = db.scalar(select(User).where(User.mobile == mobile))
    if user and not user.is_active:
        raise ValueError("This account has been deleted.")
    if not user:
        user = User(
            public_id=next_public_id(db),
            mobile=mobile,
            role="admin" if mobile == settings.admin_mobile else "student",
            consent_status=consent,
            consent_at=datetime.now(timezone.utc) if consent else None,
        )
        db.add(user)
        db.flush()
    else:
        if consent:
            user.consent_status = True
            user.consent_at = datetime.now(timezone.utc)
    user.last_login = datetime.now(timezone.utc)
    db.commit()
    db.refresh(user)
    return user


def fingerprint_mobile(mobile: str) -> str:
    return hashlib.sha256(mobile.encode()).hexdigest()[:10]
