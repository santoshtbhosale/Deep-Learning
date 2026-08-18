"""DEMO seed data — clearly marked. Do not treat as official CET Cell cutoffs."""

from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.models import (
    AppSetting,
    Branch,
    CapRule,
    College,
    DseCutoff,
    FeCutoff,
    ModelEvaluation,
    SeatMatrix,
    User,
)
from app.services.otp import next_public_id

settings = get_settings()

CITIES = [
    ("Pune", "Pune"),
    ("Mumbai", "Mumbai"),
    ("Nagpur", "Nagpur"),
    ("Nashik", "Nashik"),
    ("Kolhapur", "Kolhapur"),
    ("Chhatrapati Sambhajinagar", "Chhatrapati Sambhajinagar"),
]

COLLEGE_TYPES = ["Government", "Government Aided", "Private"]

FE_BRANCHES = [
    ("FE-CS", "Computer Engineering", "CS"),
    ("FE-CSE", "Computer Science and Engineering", "CSE"),
    ("FE-IT", "Information Technology", "IT"),
    ("FE-AIDS", "Artificial Intelligence and Data Science", "AIDS"),
    ("FE-ENTC", "Electronics and Telecommunication", "ENTC"),
    ("FE-EE", "Electrical Engineering", "EE"),
    ("FE-ME", "Mechanical Engineering", "ME"),
    ("FE-CE", "Civil Engineering", "CE"),
]

DSE_BRANCHES = [
    ("DSE-CS", "Computer Engineering", "CS"),
    ("DSE-IT", "Information Technology", "IT"),
    ("DSE-ENTC", "Electronics and Telecommunication", "ENTC"),
    ("DSE-EE", "Electrical Engineering", "EE"),
    ("DSE-ME", "Mechanical Engineering", "ME"),
    ("DSE-CE", "Civil Engineering", "CE"),
    ("DSE-AUTO", "Automobile Engineering", "AUTO"),
]

COLLEGES = [
    ("COEP", "COEP Technological University (DEMO)", "SPPU", "Pune", "Pune", "Government"),
    ("VJTI", "Veermata Jijabai Technological Institute (DEMO)", "Mumbai University", "Mumbai", "Mumbai", "Government"),
    ("WCE", "Walchand College of Engineering (DEMO)", "Shivaji University", "Kolhapur", "Sangli", "Government Aided"),
    ("PICT", "Pune Institute of Computer Technology (DEMO)", "SPPU", "Pune", "Pune", "Private"),
    ("VITP", "Vishwakarma Institute of Technology (DEMO)", "SPPU", "Pune", "Pune", "Private"),
    ("SPIT", "Sardar Patel Institute of Technology (DEMO)", "Mumbai University", "Mumbai", "Mumbai", "Private"),
    ("YCMOU", "Yeshwantrao Chavan College of Engineering (DEMO)", "RTMNU", "Nagpur", "Nagpur", "Private"),
    ("KKW", "K. K. Wagh Institute of Engineering (DEMO)", "SPPU", "Nashik", "Nashik", "Private"),
    ("GECA", "Government College of Engineering Aurangabad (DEMO)", "BAMU", "Chhatrapati Sambhajinagar", "Chhatrapati Sambhajinagar", "Government"),
    ("MITP", "MIT World Peace University Faculty of Engineering (DEMO)", "MIT-WPU", "Pune", "Pune", "Private"),
    ("DYP", "Dr. D. Y. Patil Institute of Technology (DEMO)", "SPPU", "Pune", "Pune", "Private"),
    ("RCOEM", "Shri Ramdeobaba College of Engineering (DEMO)", "RTMNU", "Nagpur", "Nagpur", "Private"),
]


def _fe_cutoff(college_idx: int, branch_idx: int, round_no: int, year: int) -> float:
    base = 96.2 - college_idx * 3.4 - branch_idx * 1.6
    drop = (round_no - 1) * 1.15
    year_shift = (2024 - year) * 0.4
    return round(max(55.0, min(99.5, base - drop - year_shift)), 2)


def _dse_cutoff(college_idx: int, branch_idx: int, round_no: int, year: int) -> float:
    base = 92.4 - college_idx * 2.1 - branch_idx * 1.1
    drop = (round_no - 1) * 0.85
    year_shift = (2024 - year) * 0.25
    return round(max(58.0, min(98.0, base - drop - year_shift)), 2)


def seed_if_empty(db: Session) -> None:
    if db.scalar(select(College).limit(1)):
        return

    admin = db.scalar(select(User).where(User.mobile == settings.admin_mobile))
    if not admin:
        db.add(
            User(
                public_id="CAPAI-ADMIN",
                mobile=settings.admin_mobile,
                role="admin",
                consent_status=True,
                consent_at=datetime.now(timezone.utc),
            )
        )

    for cid, name, uni, city, dist, ctype in COLLEGES:
        db.add(
            College(
                college_id=cid,
                college_name=name,
                university=uni,
                city=city,
                district=dist,
                college_type=ctype,
                is_demo=True,
            )
        )

    for bid, name, code in FE_BRANCHES:
        db.add(Branch(branch_id=bid, branch_name=name, branch_code=code, admission_types="FE"))
    for bid, name, code in DSE_BRANCHES:
        db.add(Branch(branch_id=bid, branch_name=name, branch_code=code, admission_types="DSE"))

    categories = ["OPEN", "OBC", "SC", "ST", "EWS"]
    for year in (2023, 2024):
        for ci, (cid, *_rest) in enumerate(COLLEGES):
            for bi, (bid, _n, _c) in enumerate(FE_BRANCHES):
                for rnd in (1, 2, 3, 4):
                    for cat in categories:
                        adj = 0 if cat == "OPEN" else {"OBC": 2.2, "SC": 8.5, "ST": 12.0, "EWS": 1.4}.get(cat, 0)
                        db.add(
                            FeCutoff(
                                year=year,
                                academic_year=f"{year}-{str(year + 1)[2:]}",
                                cap_round=rnd,
                                college_id=cid,
                                branch_id=bid,
                                category=cat,
                                quota="GOPENH" if cat == "OPEN" else f"G{cat}H",
                                cutoff=round(_fe_cutoff(ci, bi, rnd, year) - adj, 2),
                                is_demo=True,
                            )
                        )
                        if year == 2024 and rnd == 1:
                            db.add(
                                SeatMatrix(
                                    admission_type="FE",
                                    academic_year="2026-27",
                                    college_id=cid,
                                    branch_id=bid,
                                    category=cat,
                                    seats=max(2, 18 - ci - bi),
                                    is_demo=True,
                                )
                            )
            for bi, (bid, _n, _c) in enumerate(DSE_BRANCHES):
                for rnd in (1, 2, 3, 4):
                    for cat in categories:
                        adj = 0 if cat == "OPEN" else {"OBC": 1.6, "SC": 6.0, "ST": 9.0, "EWS": 1.0}.get(cat, 0)
                        db.add(
                            DseCutoff(
                                year=year,
                                academic_year=f"{year}-{str(year + 1)[2:]}",
                                cap_round=rnd,
                                college_id=cid,
                                branch_id=bid,
                                category=cat,
                                cutoff=round(_dse_cutoff(ci, bi, rnd, year) - adj, 2),
                                merit_criteria="diploma_percentage",
                                is_demo=True,
                            )
                        )
                        if year == 2024 and rnd == 1:
                            db.add(
                                SeatMatrix(
                                    admission_type="DSE",
                                    academic_year="2026-27",
                                    college_id=cid,
                                    branch_id=bid,
                                    category=cat,
                                    seats=max(2, 12 - ci // 2),
                                    is_demo=True,
                                )
                            )

    rules = [
        (
            "FE",
            1,
            "FE-R1-FREEZE",
            "If a seat is allotted in CAP Round 1, the candidate must follow the freeze / float / slide choices published in the official CAP information brochure for that year. Always verify the current official notice.",
            "Official CAP Information Brochure (to be uploaded by admin) — DEMO placeholder rule text",
        ),
        (
            "FE",
            2,
            "FE-R2-SLIDE",
            "CAP Round 2 processing depends on vacancy after Round 1 and the candidate's reported status. Confirm freeze/float/slide and reporting deadlines from the official brochure.",
            "Official CAP Information Brochure — DEMO placeholder",
        ),
        (
            "FE",
            3,
            "FE-R3-VACANCY",
            "Later rounds typically consider remaining vacancies. Candidates should not assume a better college will open; verify vacancy publications from the competent authority.",
            "Official CAP vacancy notices — DEMO placeholder",
        ),
        (
            "FE",
            4,
            "FE-R4-FINAL",
            "Final-round allotment and institute-level processes (if any) are governed solely by the official CET Cell / DTE notices for 2026–27.",
            "Official CAP notices — DEMO placeholder",
        ),
        (
            "DSE",
            1,
            "DSE-R1-ELIG",
            "DSE allotment uses Direct Second Year Engineering eligibility and merit as defined in the official DSE CAP brochure. Diploma percentage / merit list rules are not interchangeable with FE MHT-CET percentile logic.",
            "Official DSE CAP Information Brochure — DEMO placeholder",
        ),
        (
            "DSE",
            2,
            "DSE-R2-VAC",
            "DSE Round 2 depends on unfilled DSE seats and candidate reporting. Follow the DSE-specific schedule, not the FE schedule, unless an official combined notice says otherwise.",
            "Official DSE CAP brochure — DEMO placeholder",
        ),
        (
            "DSE",
            3,
            "DSE-R3-REP",
            "Seat cancellation, betterment, and reporting for DSE must be read from the DSE CAP rules for the relevant academic year.",
            "Official DSE CAP brochure — DEMO placeholder",
        ),
        (
            "DSE",
            4,
            "DSE-R4-FINAL",
            "Treat any simulated DSE outcome in CAP AI as practice only. Official allotment is published only by the competent authority.",
            "Official DSE CAP notices — DEMO placeholder",
        ),
    ]
    for adm, rnd, code, text, source in rules:
        db.add(
            CapRule(
                admission_type=adm,
                academic_year="2026-27",
                cap_round=rnd,
                rule_code=code,
                rule=text,
                source=source,
                effective_date="2026-01-01",
                is_demo=True,
            )
        )

    db.add(AppSetting(key="premium_price_paise", value=str(settings.effective_premium_price_paise)))
    db.add(AppSetting(key="max_free_options", value="50"))
    db.add(AppSetting(key="data_notice", value="DEMO"))

    for adm, ver in (("FE", "fe-heuristic-v1"), ("DSE", "dse-heuristic-v1")):
        for p, actual in ((0.82, True), (0.71, True), (0.44, False), (0.29, False), (0.61, True), (0.18, False)):
            db.add(
                ModelEvaluation(
                    admission_type=adm,
                    model_version=ver,
                    predicted_probability=p,
                    actual_allotted=actual,
                )
            )

    db.commit()
