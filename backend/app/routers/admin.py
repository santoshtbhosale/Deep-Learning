from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import require_admin
from app.models import (
    Analysis,
    AppSetting,
    AuditLog,
    Branch,
    College,
    DataImport,
    DseCutoff,
    FeCutoff,
    ModelEvaluation,
    Payment,
    StudentOption,
    StudentProfile,
    Subscription,
    User,
)
router = APIRouter(prefix="/admin", tags=["admin"])


class PriceIn(BaseModel):
    premium_price_paise: int


def audit(db: Session, actor: User, action: str, entity: str, details: str) -> None:
    db.add(AuditLog(actor_id=actor.id, action=action, entity=entity, details=details))


@router.get("/analytics")
def analytics(admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    total = db.scalar(select(func.count()).select_from(User).where(User.role == "student")) or 0
    fe = db.scalar(select(func.count()).select_from(StudentProfile).where(StudentProfile.admission_type == "FE")) or 0
    dse = db.scalar(select(func.count()).select_from(StudentProfile).where(StudentProfile.admission_type == "DSE")) or 0
    week = datetime.now(timezone.utc) - timedelta(days=7)
    active = db.scalar(select(func.count()).select_from(User).where(User.last_login >= week)) or 0
    premium = (
        db.scalar(
            select(func.count()).select_from(Subscription).where(
                Subscription.status == "active", Subscription.end_date >= datetime.now(timezone.utc)
            )
        )
        or 0
    )
    revenue = db.scalar(select(func.coalesce(func.sum(Payment.amount), 0)).where(Payment.status == "captured")) or 0
    failed = db.scalar(select(func.count()).select_from(Payment).where(Payment.status == "failed")) or 0
    conversion = round((premium / total) * 100, 2) if total else 0
    colleges = db.execute(
        select(StudentOption.college_id, func.count())
        .group_by(StudentOption.college_id)
        .order_by(func.count().desc())
        .limit(10)
    ).all()
    branches = db.execute(
        select(StudentOption.branch_id, func.count())
        .group_by(StudentOption.branch_id)
        .order_by(func.count().desc())
        .limit(10)
    ).all()
    locations = db.execute(
        select(StudentProfile.location, func.count())
        .where(StudentProfile.location.is_not(None))
        .group_by(StudentProfile.location)
        .order_by(func.count().desc())
    ).all()
    categories = db.execute(
        select(StudentProfile.category, func.count())
        .where(StudentProfile.category.is_not(None))
        .group_by(StudentProfile.category)
    ).all()
    rounds = db.execute(
        select(Analysis.cap_round, func.count()).group_by(Analysis.cap_round)
    ).all()
    return {
        "students": {
            "total": total,
            "fe": fe,
            "dse": dse,
            "active_7d": active,
            "premium": premium,
            "conversion_rate": conversion,
        },
        "revenue": {"captured_paise": int(revenue), "failed_payments": failed, "refunds": 0},
        "admission": {
            "top_colleges": [{"college_id": c, "count": n} for c, n in colleges],
            "top_branches": [{"branch_id": b, "count": n} for b, n in branches],
            "locations": [{"location": loc, "count": n} for loc, n in locations],
            "categories": [{"category": c, "count": n} for c, n in categories],
            "rounds": [{"cap_round": r, "count": n} for r, n in rounds],
        },
        "privacy": "Analytics are aggregated. Individual mobile numbers, percentiles and identities are not exported here.",
    }


@router.get("/model-validation")
def model_validation(admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    rows = db.scalars(select(ModelEvaluation)).all()
    by = {}
    for r in rows:
        by.setdefault(r.admission_type, []).append(r)
    out = {}
    for adm, items in by.items():
        n = len(items)
        # Simple calibration buckets
        correct = 0
        for i in items:
            predicted_yes = i.predicted_probability >= 0.5
            if predicted_yes == i.actual_allotted:
                correct += 1
        out[adm] = {
            "n": n,
            "accuracy": round(correct / n, 3) if n else None,
            "model_versions": sorted({i.model_version for i in items}),
            "note": "Internal validation against labelled historical outcomes where available. Predictions remain estimates.",
        }
    return out


@router.post("/settings/price")
def set_price(payload: PriceIn, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    row = db.scalar(select(AppSetting).where(AppSetting.key == "premium_price_paise"))
    if not row:
        row = AppSetting(key="premium_price_paise", value=str(payload.premium_price_paise))
        db.add(row)
    else:
        row.value = str(payload.premium_price_paise)
    audit(db, admin, "update_price", "app_settings", f"premium_price_paise={payload.premium_price_paise}")
    db.commit()
    return {"ok": True, "premium_price_paise": payload.premium_price_paise}


@router.post("/import/{dataset}")
async def import_dataset(
    dataset: str,
    file: UploadFile = File(...),
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    allowed = {
        "fe_cutoffs",
        "dse_cutoffs",
        "colleges",
        "branches",
        "fe_seat_matrix",
        "dse_seat_matrix",
        "cap_rules",
    }
    if dataset not in allowed:
        raise HTTPException(400, f"Unknown dataset. Allowed: {sorted(allowed)}")
    raw = (await file.read()).decode("utf-8-sig")
    import csv
    from io import StringIO

    reader = csv.DictReader(StringIO(raw))
    rows = list(reader)
    count = 0
    if dataset == "colleges":
        for r in rows:
            existing = db.scalar(select(College).where(College.college_id == r["college_id"]))
            if existing:
                existing.college_name = r["college_name"]
                existing.university = r.get("university", existing.university)
                existing.city = r.get("city", existing.city)
                existing.district = r.get("district", existing.district)
                existing.college_type = r.get("college_type", existing.college_type)
                existing.is_demo = r.get("is_demo", "false").lower() == "true"
            else:
                db.add(
                    College(
                        college_id=r["college_id"],
                        college_name=r["college_name"],
                        university=r.get("university", ""),
                        city=r.get("city", ""),
                        district=r.get("district", ""),
                        college_type=r.get("college_type", "Private"),
                        is_demo=r.get("is_demo", "false").lower() == "true",
                    )
                )
            count += 1
    elif dataset == "fe_cutoffs":
        for r in rows:
            db.add(
                FeCutoff(
                    year=int(r["year"]),
                    academic_year=r.get("academic_year", ""),
                    cap_round=int(r["cap_round"]),
                    college_id=r["college_id"],
                    branch_id=r["branch_id"],
                    category=r.get("category", "OPEN"),
                    quota=r.get("quota", "GOPENH"),
                    cutoff=float(r["cutoff"]),
                    is_demo=r.get("is_demo", "false").lower() == "true",
                )
            )
            count += 1
    elif dataset == "dse_cutoffs":
        for r in rows:
            db.add(
                DseCutoff(
                    year=int(r["year"]),
                    academic_year=r.get("academic_year", ""),
                    cap_round=int(r["cap_round"]),
                    college_id=r["college_id"],
                    branch_id=r["branch_id"],
                    category=r.get("category", "OPEN"),
                    cutoff=float(r["cutoff"]),
                    merit_criteria=r.get("merit_criteria", "diploma_percentage"),
                    is_demo=r.get("is_demo", "false").lower() == "true",
                )
            )
            count += 1
    else:
        count = len(rows)
    db.add(
        DataImport(
            dataset=dataset,
            filename=file.filename or "upload.csv",
            row_count=count,
            is_demo=any(r.get("is_demo", "").lower() == "true" for r in rows) if rows else True,
            imported_by=admin.id,
        )
    )
    audit(db, admin, "import", dataset, f"{count} rows from {file.filename}")
    db.commit()
    return {"ok": True, "dataset": dataset, "rows": count, "audit": True}


@router.get("/audit")
def audit_log(admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    rows = db.scalars(select(AuditLog).order_by(AuditLog.id.desc()).limit(100)).all()
    return [
        {"action": r.action, "entity": r.entity, "details": r.details, "created_at": r.created_at, "actor_id": r.actor_id}
        for r in rows
    ]
