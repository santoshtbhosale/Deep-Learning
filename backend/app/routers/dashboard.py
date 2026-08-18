from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.deps import get_current_user
from app.models import Analysis, Prediction, StudentOption, StudentProfile, User
from app.services.payments import is_premium

router = APIRouter(prefix="/dashboard", tags=["dashboard"])
settings = get_settings()


@router.get("")
def dashboard(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    analyses = db.scalars(select(Analysis).where(Analysis.user_id == user.id).order_by(Analysis.id.desc())).all()
    latest = analyses[0] if analyses else None
    options = 0
    good = moderate = high = 0
    risk_score = None
    if latest:
        options = len(db.scalars(select(StudentOption).where(StudentOption.analysis_id == latest.id)).all())
        preds = db.scalars(select(Prediction).where(Prediction.analysis_id == latest.id)).all()
        good = sum(1 for p in preds if p.risk == "good")
        moderate = sum(1 for p in preds if p.risk == "moderate")
        high = sum(1 for p in preds if p.risk == "high_risk")
        n = max(1, len(preds)) if preds else 0
        if preds:
            risk_score = int(round(100 * (high * 1.0 + moderate * 0.55 + good * 0.15) / n))
    fe = db.scalar(
        select(StudentProfile).where(StudentProfile.user_id == user.id, StudentProfile.admission_type == "FE")
    )
    dse = db.scalar(
        select(StudentProfile).where(StudentProfile.user_id == user.id, StudentProfile.admission_type == "DSE")
    )
    qualification = None
    if latest and latest.admission_type == "FE" and fe and fe.fe:
        qualification = {"type": "CET Percentile", "value": fe.fe.cet_percentile}
    if latest and latest.admission_type == "DSE" and dse and dse.dse:
        qualification = {"type": "Diploma %", "value": dse.dse.diploma_percentage}
    return {
        "public_id": user.public_id,
        "premium": is_premium(db, user.id) or user.role == "admin",
        "latest": {
            "id": latest.public_id if latest else None,
            "admission_type": latest.admission_type if latest else None,
            "admission_label": (
                f"{latest.admission_type} Engineering CAP Admission {settings.academic_year.replace('-', '–')}"
                if latest
                else None
            ),
            "selected_options": options,
            "max_options": latest.max_options if latest else None,
            "good": good,
            "moderate": moderate,
            "high_risk": high,
            "risk_score": risk_score,
            "qualification": qualification,
        }
        if latest
        else None,
        "saved_count": sum(1 for a in analyses if a.status == "saved"),
    }
