from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.deps import get_current_user
from app.models import Analysis, User
from app.routers.analysis import (
    _ensure_ranked,
    _label,
    _risk_payload,
    _run_predictions,
    get_analysis,
)
from app.services.payments import create_order, get_price_paise, is_premium, verify_and_activate
from app.services.pdf import build_report_pdf

router = APIRouter(tags=["premium"])
settings = get_settings()


class VerifyIn(BaseModel):
    order_id: str
    payment_id: str | None = None
    signature: str | None = None


@router.get("/premium/plan")
def plan(db: Session = Depends(get_db)):
    paise = get_price_paise(db)
    return {
        "name": "CAP AI Premium",
        "plan": settings.premium_plan_name,
        "amount_paise": paise,
        "amount_display": f"₹{paise // 100}",
        "season": settings.premium_season_label,
        "one_time": True,
        "features": [
            "AI Recommended Preference Order 1–20",
            "Compare All CAP Rounds",
            "Admission Probability",
            "Full Option Form Risk Analysis",
            "CAP Decision Simulator",
            "Seat Movement Simulator",
            "My 20 vs Better 20",
            "Explain My Ranking",
            "CAP Rules Impact",
            "Complete PDF Report",
            "CAP Practice Mode",
        ],
        "student_features": [
            "कॉलेजचा 1 ते 20 योग्य क्रम",
            "तुमच्या Branch आणि आवडीनुसार क्रम",
            "मागील वर्षाच्या Cutoff चा विचार",
            "CAP Round नुसार योग्य क्रम",
            "प्रत्येक कॉलेजसाठी सोपे कारण",
            "Final Preference List",
        ],
        "positioning": {"free": "Know Your Chances", "premium": "Know What To Do"},
        "test_mode": settings.payment_test_enabled,
    }


@router.post("/premium/order")
def order(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return create_order(db, user.id)


@router.post("/premium/verify")
def verify(payload: VerifyIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    try:
        sub = verify_and_activate(db, user.id, payload.order_id, payload.payment_id, payload.signature)
    except ValueError as exc:
        raise HTTPException(400, str(exc)) from exc
    except Exception as exc:
        raise HTTPException(400, "Payment verification failed") from exc
    return {
        "status": "active",
        "plan": sub.plan,
        "start_date": sub.start_date,
        "end_date": sub.end_date,
        "premium": True,
    }


@router.get("/premium/status")
def status(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return {"premium": is_premium(db, user.id) or user.role == "admin"}


@router.get("/analyses/{public_id}/report.pdf")
def report_pdf(public_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not (is_premium(db, user.id) or user.role == "admin"):
        raise HTTPException(402, "Complete PDF Report is a Premium feature")
    a = get_analysis(db, user, public_id)
    preds = _run_predictions(db, user, a)
    risk = _risk_payload(preds)
    ranked = _ensure_ranked(db, user, a)
    pdf = build_report_pdf(
        {
            "public_id": user.public_id,
            "admission_label": _label(a.admission_type),
            "cap_round": a.cap_round,
            "options": [
                {
                    "college_name": p.college_name,
                    "branch_name": p.branch_name,
                    "probability": p.probability,
                }
                for p in preds
            ],
            "risk_score": risk["risk_score"],
            "risk_label": risk["risk_label"],
            "strategies": "See in-app CAP Decision Simulator for dream / balanced / safe estimates.",
            "alt_count": 0,
            "summary": "Review AI recommended order, then confirm the official CAP brochure before you submit.",
            "is_demo": settings.data_is_demo,
            "ranked": ranked,
        }
    )
    return Response(
        content=pdf,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="cap-ai-report-{public_id}.pdf"'},
    )
