from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user
from app.models import User
from app.security import create_access_token
from app.services.otp import issue_otp, verify_and_login

router = APIRouter(prefix="/auth", tags=["auth"])


class SendOtpIn(BaseModel):
    mobile: str


class VerifyOtpIn(BaseModel):
    mobile: str
    otp: str = Field(min_length=6, max_length=6)
    consent: bool = False


@router.post("/send-otp")
def send_otp(payload: SendOtpIn, db: Session = Depends(get_db)):
    try:
        return issue_otp(db, payload.mobile)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/verify-otp")
def verify_otp(payload: VerifyOtpIn, db: Session = Depends(get_db)):
    if not payload.consent:
        raise HTTPException(status_code=400, detail="Consent is required to continue.")
    try:
        user = verify_and_login(db, payload.mobile, payload.otp, payload.consent)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    token = create_access_token(user.public_id, user.role)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "public_id": user.public_id,
            "role": user.role,
            "consent_status": user.consent_status,
            "mobile_masked": f"XXXXXX{user.mobile[-4:]}",
        },
    }


@router.get("/me")
def me(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    from app.services.payments import is_premium

    return {
        "public_id": user.public_id,
        "role": user.role,
        "consent_status": user.consent_status,
        "premium": is_premium(db, user.id) or user.role == "admin",
        "mobile_masked": f"XXXXXX{user.mobile[-4:]}",
        "created_at": user.created_at,
    }


@router.post("/consent")
def consent(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    from datetime import datetime, timezone

    user.consent_status = True
    user.consent_at = datetime.now(timezone.utc)
    db.commit()
    return {"ok": True}


@router.post("/delete-account")
def delete_account(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    from datetime import datetime, timezone

    user.deletion_requested_at = datetime.now(timezone.utc)
    user.is_active = False
    user.mobile = f"deleted-{user.id}"
    db.commit()
    return {"ok": True, "message": "Account scheduled for deletion. Personal identifiers have been removed from the active profile."}
