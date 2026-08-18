from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.deps import get_current_user
from app.models import Branch, CapRule, College, DseCutoff, FeCutoff, User

router = APIRouter(prefix="/catalog", tags=["catalog"])
settings = get_settings()


@router.get("/meta")
def meta():
    return {
        "academic_year": settings.academic_year,
        "admission_types": [
            {
                "code": "FE",
                "title": "FE Engineering",
                "subtitle": "First Year B.E./B.Tech",
                "label": f"FE Engineering CAP Admission {settings.academic_year.replace('-', '–')}",
            },
            {
                "code": "DSE",
                "title": "DSE Engineering",
                "subtitle": "Direct Second Year B.E./B.Tech",
                "label": f"DSE Engineering CAP Admission {settings.academic_year.replace('-', '–')}",
            },
        ],
        "data_is_demo": settings.data_is_demo,
        "disclaimer": (
            "Admission predictions are estimates based on historical and available data. "
            "They do not guarantee admission. Actual allotment depends on official CAP rules, "
            "seat availability, applicant preferences, merit and competition for the relevant year. "
            "Students must verify the final official CAP information before submission."
        ),
        "independent_notice": "CAP AI is an independent admission guidance platform, not an official Government / CET Cell application.",
    }


@router.get("/branches")
def branches(admission_type: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    rows = db.scalars(select(Branch).where(Branch.admission_types.contains(admission_type))).all()
    return [{"branch_id": b.branch_id, "branch_name": b.branch_name, "branch_code": b.branch_code} for b in rows]


@router.get("/colleges")
def colleges(
    admission_type: str,
    q: str | None = None,
    city: str | None = None,
    district: str | None = None,
    college_type: str | None = None,
    branch_id: str | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    stmt = select(College)
    if q:
        like = f"%{q}%"
        stmt = stmt.where(
            or_(
                College.college_name.ilike(like),
                College.city.ilike(like),
                College.district.ilike(like),
                College.college_id.ilike(like),
                College.university.ilike(like),
            )
        )
    if city:
        stmt = stmt.where(College.city == city)
    if district:
        stmt = stmt.where(College.district == district)
    if college_type and college_type != "All":
        stmt = stmt.where(College.college_type == college_type)
    rows = db.scalars(stmt).all()
    return [
        {
            "college_id": c.college_id,
            "college_name": c.college_name,
            "university": c.university,
            "city": c.city,
            "district": c.district,
            "college_type": c.college_type,
            "is_demo": c.is_demo,
        }
        for c in rows
    ]


@router.get("/cutoff")
def cutoff(
    admission_type: str,
    college_id: str,
    branch_id: str,
    cap_round: int = Query(ge=1, le=4),
    category: str = "OPEN",
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if admission_type not in {"FE", "DSE"}:
        raise HTTPException(400, "admission_type must be FE or DSE")
    branch = db.scalar(select(Branch).where(Branch.branch_id == branch_id))
    if branch and admission_type not in (branch.admission_types or ""):
        raise HTTPException(400, f"{admission_type} cutoff lookup cannot use a {branch.admission_types} branch")
    if admission_type == "FE":
        rows = db.scalars(
            select(FeCutoff).where(
                FeCutoff.college_id == college_id,
                FeCutoff.branch_id == branch_id,
                FeCutoff.cap_round == cap_round,
                FeCutoff.category == category,
            )
        ).all()
        return [
            {"year": r.year, "cutoff": r.cutoff, "quota": r.quota, "is_demo": r.is_demo, "cap_round": r.cap_round}
            for r in rows
        ]
    rows = db.scalars(
        select(DseCutoff).where(
            DseCutoff.college_id == college_id,
            DseCutoff.branch_id == branch_id,
            DseCutoff.cap_round == cap_round,
            DseCutoff.category == category,
        )
    ).all()
    return [
        {
            "year": r.year,
            "cutoff": r.cutoff,
            "merit_criteria": r.merit_criteria,
            "is_demo": r.is_demo,
            "cap_round": r.cap_round,
        }
        for r in rows
    ]


@router.get("/rules")
def rules(
    admission_type: str,
    cap_round: int = Query(ge=1, le=4),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    rows = db.scalars(
        select(CapRule).where(CapRule.admission_type == admission_type, CapRule.cap_round == cap_round)
    ).all()
    return [
        {
            "rule_code": r.rule_code,
            "rule": r.rule,
            "source": r.source,
            "effective_date": r.effective_date,
            "cap_round": r.cap_round,
            "is_demo": r.is_demo,
            "verify": "Always verify the final official CAP notice before submitting.",
        }
        for r in rows
    ]
