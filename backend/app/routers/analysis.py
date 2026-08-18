from __future__ import annotations

from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.deps import get_current_user
from app.engines.base import CutoffPoint, StudentSnapshot
from app.engines.ranker import RecommendationRanker
from app.engines.registry import get_engine
from app.models import (
    Analysis,
    Branch,
    College,
    DseCutoff,
    DseProfile,
    FeCutoff,
    FeProfile,
    Prediction,
    RecommendedOrder,
    StudentOption,
    StudentProfile,
    User,
)
from app.services.payments import is_premium

router = APIRouter(prefix="/analyses", tags=["analyses"])
settings = get_settings()
ranker = RecommendationRanker()


class AnalysisCreate(BaseModel):
    admission_type: str
    cap_round: int | None = Field(default=1, ge=1, le=4)
    compare_all_rounds: bool = False
    max_options: int = Field(default=20, ge=1, le=80)
    preferred_branch: str | None = None
    preferred_location: str | None = None
    college_type: str | None = "All"
    hostel_required: bool = False
    fee_preference: str | None = None
    name: str | None = None


class AnalysisUpdate(BaseModel):
    admission_type: str | None = None
    cap_round: int | None = Field(default=None, ge=1, le=4)
    compare_all_rounds: bool | None = None
    max_options: int | None = Field(default=None, ge=1, le=80)
    preferred_branch: str | None = None
    preferred_location: str | None = None
    college_type: str | None = None
    hostel_required: bool | None = None
    fee_preference: str | None = None
    name: str | None = None


class OptionItem(BaseModel):
    college_id: str
    branch_id: str


class OptionsIn(BaseModel):
    items: list[OptionItem]


class ReorderIn(BaseModel):
    order: list[OptionItem]


def _label(admission_type: str) -> str:
    year = settings.academic_year.replace("-", "–")
    return f"{admission_type} Engineering CAP Admission {year}"


def _student_snapshot(db: Session, user: User, analysis: Analysis) -> StudentSnapshot:
    profile = db.scalar(
        select(StudentProfile).where(
            StudentProfile.user_id == user.id, StudentProfile.admission_type == analysis.admission_type
        )
    )
    if not profile:
        raise HTTPException(400, "Complete your student profile first")
    if analysis.admission_type == "FE":
        fe = db.scalar(select(FeProfile).where(FeProfile.profile_id == profile.id))
        if not fe or fe.cet_percentile is None:
            raise HTTPException(400, "FE profile requires MHT-CET percentile")
        return StudentSnapshot(
            admission_type="FE",
            category=profile.category or "OPEN",
            gender=profile.gender,
            domicile=bool(profile.domicile),
            location=profile.location,
            preferred_branch=analysis.preferred_branch,
            preferred_location=analysis.preferred_location,
            college_type=analysis.college_type,
            hostel_required=analysis.hostel_required,
            score=fe.cet_percentile,
            rank=fe.cet_rank,
            jee_percentile=fe.jee_percentile,
            ews=profile.ews,
            tfws=profile.tfws,
            home_university=profile.home_university,
        )
    dse = db.scalar(select(DseProfile).where(DseProfile.profile_id == profile.id))
    if not dse or dse.diploma_percentage is None:
        raise HTTPException(400, "DSE profile requires diploma percentage")
    return StudentSnapshot(
        admission_type="DSE",
        category=profile.category or "OPEN",
        gender=profile.gender,
        domicile=bool(profile.domicile),
        location=profile.location,
        preferred_branch=analysis.preferred_branch,
        preferred_location=analysis.preferred_location,
        college_type=analysis.college_type,
        hostel_required=analysis.hostel_required,
        score=dse.diploma_percentage,
        rank=dse.merit_rank,
        diploma_branch=dse.diploma_branch,
        ews=profile.ews,
    )


def _cutoffs(db: Session, admission_type: str) -> list[CutoffPoint]:
    if admission_type == "FE":
        rows = db.scalars(select(FeCutoff)).all()
        return [
            CutoffPoint(r.year, r.cap_round, r.college_id, r.branch_id, r.category, r.cutoff) for r in rows
        ]
    rows = db.scalars(select(DseCutoff)).all()
    return [CutoffPoint(r.year, r.cap_round, r.college_id, r.branch_id, r.category, r.cutoff) for r in rows]


def _college_map(db: Session) -> dict[str, College]:
    return {c.college_id: c for c in db.scalars(select(College)).all()}


def _branch_map(db: Session) -> dict[str, Branch]:
    return {b.branch_id: b for b in db.scalars(select(Branch)).all()}


def _validate_option_pair(db: Session, admission_type: str, college_id: str, branch_id: str) -> None:
    college = db.scalar(select(College).where(College.college_id == college_id))
    branch = db.scalar(select(Branch).where(Branch.branch_id == branch_id))
    if not college or not branch:
        raise HTTPException(400, "Unknown college or branch")
    if admission_type not in (branch.admission_types or ""):
        raise HTTPException(
            400,
            f"{admission_type} analyses can only include {admission_type} branches. FE and DSE datasets are separate.",
        )


def get_analysis(db: Session, user: User, public_id: str) -> Analysis:
    a = db.scalar(select(Analysis).where(Analysis.public_id == public_id, Analysis.user_id == user.id))
    if not a:
        raise HTTPException(404, "Analysis not found")
    return a


def serialize_analysis(a: Analysis) -> dict:
    return {
        "id": a.public_id,
        "admission_type": a.admission_type,
        "admission_label": _label(a.admission_type),
        "academic_year": a.academic_year,
        "cap_round": a.cap_round,
        "compare_all_rounds": a.compare_all_rounds,
        "max_options": a.max_options,
        "preferred_branch": a.preferred_branch,
        "preferred_location": a.preferred_location,
        "college_type": a.college_type,
        "hostel_required": a.hostel_required,
        "fee_preference": a.fee_preference,
        "strategy": a.strategy,
        "status": a.status,
        "name": a.name,
    }


CHANCE_LABELS_MR = {
    "good": "🟢 प्रवेशाची शक्यता चांगली",
    "moderate": "🟡 प्रवेश मिळू शकतो",
    "high_risk": "🔴 प्रवेशासाठी अधिक स्पर्धा",
}


def _simple_reason(pred, student: StudentSnapshot) -> str:
    if pred.risk == "good":
        return "तुमच्या गुणांनुसार आणि Branch preference नुसार चांगला पर्याय."
    if pred.risk == "moderate":
        return "तुमच्या आवडीशी आणि मागील Cutoff शी चांगले जुळते."
    return "तुमच्या profile साठी योग्य पर्याय. प्रवेशासाठी स्पर्धा जास्त असू शकते."


def _student_college_card(pred, rank: int, student: StudentSnapshot) -> dict:
    score_label = "तुमचा Percentile" if student.admission_type == "FE" else "तुमचे Diploma %"
    cutoff = pred.historical_cutoff
    return {
        "rank": rank,
        "college_id": pred.college_id,
        "college_name": pred.college_name,
        "branch_id": pred.branch_id,
        "branch_name": pred.branch_name,
        "city": pred.city,
        "college_type": pred.college_type,
        "is_demo": pred.is_demo,
        "cutoff_display": None if cutoff is None else f"{cutoff:.2f}",
        "student_score_display": f"{pred.student_score:.2f}",
        "score_label": score_label,
        "chance": pred.risk,
        "chance_label": CHANCE_LABELS_MR.get(pred.risk, CHANCE_LABELS_MR["moderate"]),
        "simple_reason": _simple_reason(pred, student),
    }


def _matches_pref(text: str | None, pref: str | None) -> bool:
    if not pref or pref.strip().lower() in {"all", "other", "कोणतेही"}:
        return True
    hay = (text or "").lower()
    needle = pref.strip().lower()
    return needle in hay or hay in needle


def _discover_predictions(db: Session, user: User, a: Analysis):
    student = _student_snapshot(db, user, a)
    if not student.preferred_branch and a.preferred_branch:
        student.preferred_branch = a.preferred_branch
    if not student.preferred_location:
        student.preferred_location = a.preferred_location or student.location
    engine = get_engine(a.admission_type)
    cutoffs = _cutoffs(db, a.admission_type)
    colleges = db.scalars(select(College)).all()
    branches = [b for b in db.scalars(select(Branch)).all() if a.admission_type in (b.admission_types or "")]
    cap_round = a.cap_round or 1
    preds = []
    for college in colleges:
        for branch in branches:
            option = {
                "college_id": college.college_id,
                "college_name": college.college_name,
                "branch_id": branch.branch_id,
                "branch_name": branch.branch_name,
                "city": college.city,
                "college_type": college.college_type,
                "is_demo": college.is_demo,
            }
            preds.append(engine.predict_option(student, option, cutoffs, cap_round))
    preferred = [
        p
        for p in preds
        if _matches_pref(p.branch_name, a.preferred_branch) or _matches_pref(p.branch_id, a.preferred_branch)
    ]
    pool = preferred or preds
    located = [p for p in pool if _matches_pref(p.city, a.preferred_location)]
    if located:
        pool = located + [p for p in pool if p not in located]
    scored = []
    for i, p in enumerate(pool):
        score, _why = ranker.score_option(p, student, student_priority=max(40.0, 100 - i * 2))
        scored.append((score, p))
    scored.sort(key=lambda t: t[0], reverse=True)
    limit = max(1, min(a.max_options or 20, 80))
    return student, [p for _s, p in scored[:limit]]


@router.post("")
def create_analysis(payload: AnalysisCreate, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if payload.admission_type not in {"FE", "DSE"}:
        raise HTTPException(400, "Admission type must be FE or DSE")
    premium = is_premium(db, user.id) or user.role == "admin"
    if payload.compare_all_rounds and not premium:
        raise HTTPException(402, "Compare All Rounds is a Premium feature")
    a = Analysis(
        public_id=uuid4().hex[:12],
        user_id=user.id,
        admission_type=payload.admission_type,
        academic_year=settings.academic_year,
        cap_round=payload.cap_round,
        compare_all_rounds=payload.compare_all_rounds and premium,
        max_options=payload.max_options,
        preferred_branch=payload.preferred_branch,
        preferred_location=payload.preferred_location,
        college_type=payload.college_type,
        hostel_required=payload.hostel_required,
        fee_preference=payload.fee_preference,
        name=payload.name or f"{payload.admission_type} analysis",
        status="draft",
    )
    db.add(a)
    db.commit()
    db.refresh(a)
    return serialize_analysis(a)


@router.get("")
def list_analyses(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.scalars(select(Analysis).where(Analysis.user_id == user.id).order_by(Analysis.id.desc())).all()
    return [serialize_analysis(a) for a in rows]


@router.get("/{public_id}")
def get_one(public_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return serialize_analysis(get_analysis(db, user, public_id))


@router.get("/{public_id}/discover")
def discover_colleges(public_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Free student college discovery — labels only, no raw model scores."""
    a = get_analysis(db, user, public_id)
    student, preds = _discover_predictions(db, user, a)
    return {
        "analysis": serialize_analysis(a),
        "count": len(preds),
        "colleges": [_student_college_card(p, i, student) for i, p in enumerate(preds, start=1)],
        "is_demo": settings.data_is_demo,
    }


@router.get("/{public_id}/options")
def list_options(public_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    a = get_analysis(db, user, public_id)
    student = _student_snapshot(db, user, a)
    engine = get_engine(a.admission_type)
    cutoffs = _cutoffs(db, a.admission_type)
    colleges = _college_map(db)
    branches = _branch_map(db)
    options = db.scalars(
        select(StudentOption).where(StudentOption.analysis_id == a.id).order_by(StudentOption.preference_number)
    ).all()
    items = []
    for opt in options:
        college = colleges.get(opt.college_id)
        branch = branches.get(opt.branch_id)
        if not college or not branch:
            continue
        if a.admission_type not in (branch.admission_types or ""):
            continue
        option = {
            "college_id": college.college_id,
            "college_name": college.college_name,
            "branch_id": branch.branch_id,
            "branch_name": branch.branch_name,
            "city": college.city,
            "college_type": college.college_type,
            "is_demo": college.is_demo,
        }
        pred = engine.predict_option(student, option, cutoffs, a.cap_round or 1)
        card = _student_college_card(pred, opt.preference_number, student)
        items.append(card)
    return {"selected": len(items), "max": a.max_options, "items": items, "analysis": serialize_analysis(a)}


@router.patch("/{public_id}")
def update_analysis(
    public_id: str, payload: AnalysisUpdate, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    a = get_analysis(db, user, public_id)
    if payload.admission_type and payload.admission_type != a.admission_type:
        raise HTTPException(400, "Cannot change admission type on an existing analysis. Start a new analysis.")
    premium = is_premium(db, user.id) or user.role == "admin"
    if payload.cap_round is not None:
        a.cap_round = payload.cap_round
    if payload.compare_all_rounds is not None:
        if payload.compare_all_rounds and not premium:
            raise HTTPException(402, "Compare All Rounds is a Premium feature")
        a.compare_all_rounds = payload.compare_all_rounds and premium
    if payload.max_options is not None:
        a.max_options = payload.max_options
    if payload.preferred_branch is not None:
        a.preferred_branch = payload.preferred_branch
    if payload.preferred_location is not None:
        a.preferred_location = payload.preferred_location
    if payload.college_type is not None:
        a.college_type = payload.college_type
    if payload.hostel_required is not None:
        a.hostel_required = payload.hostel_required
    if payload.fee_preference is not None:
        a.fee_preference = payload.fee_preference
    if payload.name:
        a.name = payload.name
    db.commit()
    return serialize_analysis(a)


@router.put("/{public_id}/options")
def save_options(
    public_id: str, payload: OptionsIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    a = get_analysis(db, user, public_id)
    if len(payload.items) > a.max_options:
        raise HTTPException(400, f"Maximum {a.max_options} options allowed for this analysis")
    db.execute(delete(StudentOption).where(StudentOption.analysis_id == a.id))
    for i, item in enumerate(payload.items, start=1):
        _validate_option_pair(db, a.admission_type, item.college_id, item.branch_id)
        db.add(
            StudentOption(
                user_id=user.id,
                analysis_id=a.id,
                preference_number=i,
                college_id=item.college_id,
                branch_id=item.branch_id,
                locked_by_student=True,
            )
        )
    a.status = "options_saved"
    db.commit()
    return {"selected": len(payload.items), "max": a.max_options}


def _run_predictions(db: Session, user: User, a: Analysis) -> list:
    student = _student_snapshot(db, user, a)
    engine = get_engine(a.admission_type)
    cutoffs = _cutoffs(db, a.admission_type)
    colleges = _college_map(db)
    branches = _branch_map(db)
    options = db.scalars(
        select(StudentOption).where(StudentOption.analysis_id == a.id).order_by(StudentOption.preference_number)
    ).all()
    if not options:
        raise HTTPException(400, "Select colleges first")
    cap_round = a.cap_round or 1
    db.execute(delete(Prediction).where(Prediction.analysis_id == a.id))
    results = []
    for opt in options:
        college = colleges.get(opt.college_id)
        branch = branches.get(opt.branch_id)
        if not college or not branch:
            continue
        if a.admission_type not in (branch.admission_types or ""):
            continue
        option = {
            "college_id": college.college_id,
            "college_name": college.college_name,
            "branch_id": branch.branch_id,
            "branch_name": branch.branch_name,
            "city": college.city,
            "college_type": college.college_type,
            "is_demo": college.is_demo,
        }
        pred = engine.predict_option(student, option, cutoffs, cap_round)
        db.add(
            Prediction(
                analysis_id=a.id,
                college_id=pred.college_id,
                branch_id=pred.branch_id,
                cap_round=cap_round,
                probability=pred.probability,
                risk=pred.risk,
                model_version=pred.model_version,
                factors=pred.factors | {"movement": pred.movement, "historical_cutoff": pred.historical_cutoff},
            )
        )
        results.append(pred)
    if not results:
        raise HTTPException(400, "None of the selected options match the current admission type catalog.")
    a.status = "predicted"
    db.commit()
    return results


def _risk_payload(preds) -> dict:
    good = sum(1 for p in preds if p.risk == "good")
    moderate = sum(1 for p in preds if p.risk == "moderate")
    high = sum(1 for p in preds if p.risk == "high_risk")
    n = max(1, len(preds))
    score = int(round(100 * (high * 1.0 + moderate * 0.55 + good * 0.15) / n))
    if score >= 70:
        label = "High Risk"
    elif score >= 45:
        label = "Moderate Risk"
    else:
        label = "Safer Mix"
    overall = "High Risk" if high > good else ("Moderate Risk" if moderate + high >= good else "Good Chance Mix")
    return {
        "selected": len(preds),
        "good": good,
        "moderate": moderate,
        "high_risk": high,
        "overall": overall,
        "risk_score": score,
        "risk_label": label,
        "explanation": (
            "This free score estimates how aggressive your current list is versus historical cutoffs "
            "for the selected CAP round and admission type. It is not an official risk rating."
        ),
    }


@router.post("/{public_id}/predict")
def predict(public_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    a = get_analysis(db, user, public_id)
    preds = _run_predictions(db, user, a)
    risk = _risk_payload(preds)
    items = []
    for p in preds:
        items.append(
            {
                "college_id": p.college_id,
                "college_name": p.college_name,
                "branch_id": p.branch_id,
                "branch_name": p.branch_name,
                "city": p.city,
                "college_type": p.college_type,
                "cap_round": p.cap_round,
                "historical_cutoff": p.historical_cutoff,
                "student_score": p.student_score,
                "probability": p.probability,
                "risk": p.risk,
                "is_demo": p.is_demo,
                "model_version": p.model_version,
            }
        )
    return {
        "analysis": serialize_analysis(a),
        "items": items,
        "summary": risk,
        "is_demo": settings.data_is_demo,
        "disclaimer": (
            "Admission predictions are estimates based on historical and available data. They do not guarantee admission."
        ),
    }


@router.get("/{public_id}/risk")
def risk(public_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    a = get_analysis(db, user, public_id)
    preds = _run_predictions(db, user, a)
    return _risk_payload(preds)


def _ensure_ranked(db: Session, user: User, a: Analysis, strategy: str = "balanced"):
    preds = _run_predictions(db, user, a)
    student = _student_snapshot(db, user, a)
    scored = []
    for i, p in enumerate(preds):
        priority = max(40.0, 100 - i * 3)
        score, why = ranker.score_option(p, student, student_priority=priority, strategy=strategy)
        scored.append((score, p, why))
    scored.sort(key=lambda t: t[0], reverse=True)
    db.execute(delete(RecommendedOrder).where(RecommendedOrder.analysis_id == a.id))
    out = []
    for rank, (score, p, why) in enumerate(scored, start=1):
        why_text = (
            f"Ranked #{rank} because branch fit is {why['branch_match']}%, "
            f"historical cutoff fit is {why['historical_cutoff_fit']}%, "
            f"and estimated admission probability is {why['admission_probability']}% "
            f"for {student.admission_type} {settings.academic_year}."
        )
        explanation = {**why, "narrative": why_text, "why_title": f"Why is this #{rank}?"}
        db.add(
            RecommendedOrder(
                analysis_id=a.id,
                college_id=p.college_id,
                branch_id=p.branch_id,
                recommended_rank=rank,
                score=score,
                explanation=explanation,
            )
        )
        out.append(
            {
                "rank": rank,
                "score": score,
                "college_id": p.college_id,
                "college_name": p.college_name,
                "branch_id": p.branch_id,
                "branch_name": p.branch_name,
                "probability": p.probability,
                "risk": p.risk,
                "chance": p.risk,
                "chance_label": CHANCE_LABELS_MR.get(p.risk, CHANCE_LABELS_MR["moderate"]),
                "simple_reason": _simple_reason(p, student),
                "explanation": explanation,
                "movement": p.movement,
                "historical_cutoff": p.historical_cutoff,
                "is_demo": p.is_demo,
            }
        )
    db.commit()
    return out


@router.get("/{public_id}/recommended")
def recommended(
    public_id: str,
    strategy: str = "balanced",
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not (is_premium(db, user.id) or user.role == "admin"):
        raise HTTPException(402, "AI Recommended Preference Order is a Premium feature")
    a = get_analysis(db, user, public_id)
    return {
        "items": _ensure_ranked(db, user, a, strategy=strategy),
        "note": "You remain in control. CAP AI never submits an official option form.",
    }


@router.post("/{public_id}/reorder")
def reorder(
    public_id: str, payload: ReorderIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    if not (is_premium(db, user.id) or user.role == "admin"):
        raise HTTPException(402, "Premium required")
    a = get_analysis(db, user, public_id)
    original = _ensure_ranked(db, user, a)
    orig_ids = [(x["college_id"], x["branch_id"]) for x in original]
    new_ids = [(x.college_id, x.branch_id) for x in payload.order]
    changed = orig_ids != new_ids
    # Student-controlled reorder of their own list only — never auto-submit.
    db.execute(delete(StudentOption).where(StudentOption.analysis_id == a.id))
    for i, item in enumerate(payload.order, start=1):
        _validate_option_pair(db, a.admission_type, item.college_id, item.branch_id)
        db.add(
            StudentOption(
                user_id=user.id,
                analysis_id=a.id,
                preference_number=i,
                college_id=item.college_id,
                branch_id=item.branch_id,
                locked_by_student=True,
            )
        )
    db.commit()
    return {
        "changed": changed,
        "warning": "This change may increase/decrease admission risk." if changed else None,
        "note": "Preferences were updated in CAP AI only. Nothing was submitted to CAP.",
    }


@router.get("/{public_id}/compare-rounds")
def compare_rounds(public_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not (is_premium(db, user.id) or user.role == "admin"):
        raise HTTPException(402, "Compare All CAP Rounds is a Premium feature")
    a = get_analysis(db, user, public_id)
    student = _student_snapshot(db, user, a)
    engine = get_engine(a.admission_type)
    cutoffs = _cutoffs(db, a.admission_type)
    colleges = _college_map(db)
    branches = _branch_map(db)
    options = db.scalars(select(StudentOption).where(StudentOption.analysis_id == a.id)).all()
    table = []
    for opt in options:
        college = colleges.get(opt.college_id)
        branch = branches.get(opt.branch_id)
        if not college or not branch:
            continue
        if a.admission_type not in (branch.admission_types or ""):
            continue
        option = {
            "college_id": college.college_id,
            "college_name": college.college_name,
            "branch_id": branch.branch_id,
            "branch_name": branch.branch_name,
            "city": college.city,
            "college_type": college.college_type,
            "is_demo": college.is_demo,
        }
        rounds = {}
        for rnd in (1, 2, 3, 4):
            pred = engine.predict_option(student, option, cutoffs, rnd)
            rounds[f"cap_{rnd}"] = round(pred.probability * 100)
        table.append({"college_name": college.college_name, "branch_name": branch.branch_name, **rounds})
    return {
        "rows": table,
        "label": "Estimated chance based on historical data.",
        "disclaimer": "Not a guarantee of admission.",
    }


@router.get("/{public_id}/decision-simulator")
def decision_simulator(public_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not (is_premium(db, user.id) or user.role == "admin"):
        raise HTTPException(402, "CAP Decision Simulator is a Premium feature")
    a = get_analysis(db, user, public_id)
    out = {}
    for strategy in ("dream", "balanced", "safe"):
        ranked = _ensure_ranked(db, user, a, strategy=strategy)
        top = ranked[: max(1, min(8, len(ranked)))]
        # Simulated overall chance: 1 - product(1-p) of safer/dream subset
        prod = 1.0
        subset = ranked[:3] if strategy == "dream" else (ranked[-5:] if strategy == "safe" else ranked[2:8] or ranked)
        for item in subset:
            prod *= 1 - item["probability"]
        out[strategy] = {
            "estimated_chance_percent": round((1 - prod) * 100),
            "sample_size": len(subset),
            "top": top[:5],
        }
    return {
        "strategies": out,
        "simulation": True,
        "label": "Simulations / estimates — not official allotment.",
    }


@router.get("/{public_id}/seat-movement")
def seat_movement(public_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not (is_premium(db, user.id) or user.role == "admin"):
        raise HTTPException(402, "Seat Movement Simulator is a Premium feature")
    a = get_analysis(db, user, public_id)
    ranked = _ensure_ranked(db, user, a)
    student = _student_snapshot(db, user, a)
    series = []
    for item in ranked[:12]:
        movement = item.get("movement") or {}
        points = [{"round": r, "cutoff": movement.get(r)} for r in (1, 2, 3, 4) if movement.get(r) is not None]
        labels = {}
        for r, cutoff in movement.items():
            gap = student.score - cutoff
            if gap >= 2:
                labels[str(r)] = "Better Historical Position"
            elif gap >= 0:
                labels[str(r)] = "Possible"
            elif gap >= -2:
                labels[str(r)] = "Borderline"
            else:
                labels[str(r)] = "Reach"
        series.append(
            {
                "college_name": item["college_name"],
                "branch_name": item["branch_name"],
                "points": points,
                "student_score": student.score,
                "round_labels": labels,
            }
        )
    return {"series": series, "note": "Historical movement is not a forecast of certainty."}


@router.get("/{public_id}/alternatives")
def alternatives(public_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not (is_premium(db, user.id) or user.role == "admin"):
        raise HTTPException(402, "My 20 vs Better Balanced 20 is a Premium feature")
    a = get_analysis(db, user, public_id)
    current = _run_predictions(db, user, a)
    current_score = 100 - _risk_payload(current)["risk_score"] * 0.5
    current_score = int(max(0, min(100, current_score + sum(p.probability for p in current) / max(1, len(current)) * 40)))
    student = _student_snapshot(db, user, a)
    engine = get_engine(a.admission_type)
    cutoffs = _cutoffs(db, a.admission_type)
    selected = {(p.college_id, p.branch_id) for p in current}
    alts = []
    colleges = db.scalars(select(College)).all()
    branches = [
        b
        for b in db.scalars(select(Branch)).all()
        if a.admission_type in b.admission_types
    ]
    for college in colleges:
        if a.preferred_location and a.preferred_location != "Other" and college.city != a.preferred_location:
            if a.preferred_location not in college.city:
                continue
        for branch in branches:
            if a.preferred_branch and a.preferred_branch.lower() not in branch.branch_name.lower():
                continue
            key = (college.college_id, branch.branch_id)
            if key in selected:
                continue
            option = {
                "college_id": college.college_id,
                "college_name": college.college_name,
                "branch_id": branch.branch_id,
                "branch_name": branch.branch_name,
                "city": college.city,
                "college_type": college.college_type,
                "is_demo": college.is_demo,
            }
            pred = engine.predict_option(student, option, cutoffs, a.cap_round or 1)
            if pred.risk == "high_risk":
                continue
            alts.append(pred)
    alts.sort(key=lambda p: p.probability, reverse=True)
    alts = alts[:6]
    balanced = int(min(100, current_score + max(0, len(alts)) * 2.5))
    return {
        "current_score": current_score,
        "balanced_score": balanced,
        "found": len(alts),
        "message": f"We found {len(alts)} potentially better-balanced alternatives.",
        "alternatives": [
            {
                "college_id": p.college_id,
                "college_name": p.college_name,
                "branch_id": p.branch_id,
                "branch_name": p.branch_name,
                "probability": p.probability,
                "risk": p.risk,
                "city": p.city,
            }
            for p in alts
        ],
        "note": "Alternatives are not added unless you choose Add to My Options.",
    }


@router.post("/{public_id}/add-option")
def add_option(public_id: str, item: dict, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    a = get_analysis(db, user, public_id)
    if not item.get("college_id") or not item.get("branch_id"):
        raise HTTPException(400, "college_id and branch_id are required")
    _validate_option_pair(db, a.admission_type, item["college_id"], item["branch_id"])
    count = len(db.scalars(select(StudentOption).where(StudentOption.analysis_id == a.id)).all())
    if count >= a.max_options:
        raise HTTPException(400, "Option limit reached. Increase the number of options or remove one.")
    exists = db.scalar(
        select(StudentOption).where(
            StudentOption.analysis_id == a.id,
            StudentOption.college_id == item["college_id"],
            StudentOption.branch_id == item["branch_id"],
        )
    )
    if exists:
        return {"ok": True, "already": True}
    db.add(
        StudentOption(
            user_id=user.id,
            analysis_id=a.id,
            preference_number=count + 1,
            college_id=item["college_id"],
            branch_id=item["branch_id"],
        )
    )
    db.commit()
    return {"ok": True, "already": False}


@router.get("/{public_id}/practice")
def practice(public_id: str, cap_round: int = 1, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not (is_premium(db, user.id) or user.role == "admin"):
        raise HTTPException(402, "CAP Practice Mode is a Premium feature")
    a = get_analysis(db, user, public_id)
    original_round = a.cap_round
    a.cap_round = cap_round
    preds = _run_predictions(db, user, a)
    a.cap_round = original_round
    db.commit()
    allotted = None
    for i, p in enumerate(preds, start=1):
        # Practice simulation using historical probability draw threshold, not official CAP.
        if p.probability >= 0.55:
            allotted = {
                "preference_number": i,
                "college_name": p.college_name,
                "branch_name": p.branch_name,
                "estimated_probability": p.probability,
            }
            break
    return {
        "round": cap_round,
        "simulated_allotment": allotted,
        "label": "Practice / Historical Simulation — Not Official Allotment",
        "empty_note": None if allotted else "No option crossed the practice threshold in this simulation.",
    }


@router.post("/{public_id}/save")
def save(public_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    a = get_analysis(db, user, public_id)
    a.status = "saved"
    db.commit()
    return {"ok": True, "status": "saved"}
