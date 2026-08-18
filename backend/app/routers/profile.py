from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.deps import get_current_user
from app.models import DseProfile, FeProfile, StudentProfile, User

router = APIRouter(prefix="/profile", tags=["profile"])
settings = get_settings()


class FeProfileIn(BaseModel):
    cet_percentile: float = Field(ge=0, le=100)
    cet_rank: int | None = Field(default=None, ge=1)
    jee_percentile: float | None = Field(default=None, ge=0, le=100)
    category: str
    gender: str
    domicile: bool
    ews: bool = False
    tfws: bool = False
    home_university: str | None = None
    location: str | None = None


class DseProfileIn(BaseModel):
    diploma_branch: str
    diploma_percentage: float = Field(ge=0, le=100)
    merit_rank: int | None = Field(default=None, ge=1)
    category: str
    gender: str
    domicile: bool
    ews: bool = False
    previous_qualification: str | None = None
    eligibility_details: str | None = None
    location: str | None = None


def _get_or_create_profile(db: Session, user: User, admission_type: str) -> StudentProfile:
    profile = db.scalar(
        select(StudentProfile).where(
            StudentProfile.user_id == user.id,
            StudentProfile.admission_type == admission_type,
            StudentProfile.academic_year == settings.academic_year,
        )
    )
    if not profile:
        profile = StudentProfile(
            user_id=user.id,
            admission_type=admission_type,
            academic_year=settings.academic_year,
        )
        db.add(profile)
        db.flush()
    return profile


@router.post("/fe")
def save_fe(payload: FeProfileIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    profile = _get_or_create_profile(db, user, "FE")
    profile.category = payload.category
    profile.gender = payload.gender
    profile.domicile = payload.domicile
    profile.ews = payload.ews
    profile.tfws = payload.tfws
    profile.home_university = payload.home_university
    profile.location = payload.location
    profile.updated_at = datetime.now(timezone.utc)
    if not profile.fe:
        profile.fe = FeProfile(user_id=user.id, profile_id=profile.id)
        db.add(profile.fe)
    profile.fe.cet_percentile = payload.cet_percentile
    profile.fe.cet_rank = payload.cet_rank
    profile.fe.jee_percentile = payload.jee_percentile
    db.commit()
    return {"ok": True, "admission_type": "FE"}


@router.post("/dse")
def save_dse(payload: DseProfileIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    profile = _get_or_create_profile(db, user, "DSE")
    profile.category = payload.category
    profile.gender = payload.gender
    profile.domicile = payload.domicile
    profile.ews = payload.ews
    profile.location = payload.location
    profile.updated_at = datetime.now(timezone.utc)
    if not profile.dse:
        profile.dse = DseProfile(user_id=user.id, profile_id=profile.id)
        db.add(profile.dse)
    profile.dse.diploma_branch = payload.diploma_branch
    profile.dse.diploma_percentage = payload.diploma_percentage
    profile.dse.merit_rank = payload.merit_rank
    profile.dse.previous_qualification = payload.previous_qualification
    profile.dse.eligibility_details = payload.eligibility_details
    db.commit()
    return {"ok": True, "admission_type": "DSE"}


@router.get("/current")
def current(admission_type: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if admission_type not in {"FE", "DSE"}:
        raise HTTPException(400, "Invalid admission type")
    profile = db.scalar(
        select(StudentProfile).where(
            StudentProfile.user_id == user.id, StudentProfile.admission_type == admission_type
        )
    )
    if not profile:
        return {"profile": None}
    data = {
        "admission_type": profile.admission_type,
        "academic_year": profile.academic_year,
        "category": profile.category,
        "gender": profile.gender,
        "domicile": profile.domicile,
        "location": profile.location,
        "home_university": profile.home_university,
        "ews": profile.ews,
        "tfws": profile.tfws,
    }
    if profile.fe:
        data["fe"] = {
            "cet_percentile": profile.fe.cet_percentile,
            "cet_rank": profile.fe.cet_rank,
            "jee_percentile": profile.fe.jee_percentile,
        }
    if profile.dse:
        data["dse"] = {
            "diploma_branch": profile.dse.diploma_branch,
            "diploma_percentage": profile.dse.diploma_percentage,
            "merit_rank": profile.dse.merit_rank,
            "previous_qualification": profile.dse.previous_qualification,
            "eligibility_details": profile.dse.eligibility_details,
        }
    return {"profile": data}
