from __future__ import annotations

from typing import Any

from app.engines.base import AdmissionEngine, ChanceBand, CutoffPoint, OptionPrediction, StudentSnapshot


def band_from_probability(p: float) -> ChanceBand:
    if p >= 0.65:
        return "good"
    if p >= 0.40:
        return "moderate"
    return "high_risk"


def logistic_from_gap(gap: float, scale: float = 6.0) -> float:
    """Map score-minus-cutoff gap to (0,1). Positive gap = above historical cutoff."""
    import math

    return 1.0 / (1.0 + math.exp(-gap / scale))


class FePredictionEngine(AdmissionEngine):
    admission_type = "FE"
    model_version = "fe-heuristic-v1"

    def predict_option(
        self,
        student: StudentSnapshot,
        option: dict[str, Any],
        cutoffs: list[CutoffPoint],
        cap_round: int,
    ) -> OptionPrediction:
        relevant = [
            c
            for c in cutoffs
            if c.college_id == option["college_id"]
            and c.branch_id == option["branch_id"]
            and c.category.upper() in {student.category.upper(), "OPEN", "GOPEN"}
        ]
        round_cutoffs = [c for c in relevant if c.cap_round == cap_round]
        latest = None
        if round_cutoffs:
            latest = sorted(round_cutoffs, key=lambda c: c.year, reverse=True)[0]
        historical = latest.cutoff if latest else None

        movement: dict[int, float] = {}
        for rnd in (1, 2, 3, 4):
            pts = [c.cutoff for c in relevant if c.cap_round == rnd]
            if pts:
                movement[rnd] = sum(pts) / len(pts)

        student_score = student.score
        if historical is None:
            probability = 0.35
            cutoff_fit = 40.0
        else:
            gap = student_score - historical
            probability = logistic_from_gap(gap, scale=4.5)
            cutoff_fit = max(0.0, min(100.0, 50 + gap * 8))

        if student.tfws:
            probability = min(0.97, probability + 0.03)
        if not student.domicile:
            probability *= 0.85

        probability = max(0.02, min(0.97, probability))

        branch_match = 100.0 if option.get("branch_name") == student.preferred_branch else 70.0
        if student.preferred_branch and option.get("branch_name"):
            if student.preferred_branch.lower() in option["branch_name"].lower():
                branch_match = 100.0
        location_pref = 85.0 if option.get("city") == student.preferred_location else 55.0
        college_pref = 80.0 if option.get("college_type") in {student.college_type, "All", None} else 60.0
        if student.college_type in (None, "All"):
            college_pref = 75.0

        movement_score = 70.0
        if movement:
            values = [movement[k] for k in sorted(movement)]
            if len(values) >= 2 and values[-1] < values[0]:
                movement_score = 78.0
            elif len(values) >= 2 and values[-1] > values[0]:
                movement_score = 58.0

        factors = {
            "branch_match": branch_match,
            "college_preference": college_pref,
            "historical_cutoff_fit": round(cutoff_fit, 1),
            "cap_movement_trend": movement_score,
            "location_preference": location_pref,
            "admission_probability": round(probability * 100, 1),
            "engine": self.admission_type,
            "disclaimer": "Estimate based on historical and available data. Not an admission guarantee.",
        }

        return OptionPrediction(
            college_id=option["college_id"],
            college_name=option["college_name"],
            branch_id=option["branch_id"],
            branch_name=option["branch_name"],
            city=option.get("city", ""),
            college_type=option.get("college_type", ""),
            cap_round=cap_round,
            historical_cutoff=historical,
            student_score=student_score,
            probability=round(probability, 4),
            risk=band_from_probability(probability),
            model_version=self.model_version,
            is_demo=bool(option.get("is_demo", True)),
            movement=movement,
            factors=factors,
        )


class DsePredictionEngine(AdmissionEngine):
    admission_type = "DSE"
    model_version = "dse-heuristic-v1"

    def predict_option(
        self,
        student: StudentSnapshot,
        option: dict[str, Any],
        cutoffs: list[CutoffPoint],
        cap_round: int,
    ) -> OptionPrediction:
        relevant = [
            c
            for c in cutoffs
            if c.college_id == option["college_id"]
            and c.branch_id == option["branch_id"]
            and c.category.upper() in {student.category.upper(), "OPEN"}
        ]
        round_cutoffs = [c for c in relevant if c.cap_round == cap_round]
        latest = sorted(round_cutoffs, key=lambda c: c.year, reverse=True)[0] if round_cutoffs else None
        historical = latest.cutoff if latest else None

        movement: dict[int, float] = {}
        for rnd in (1, 2, 3, 4):
            pts = [c.cutoff for c in relevant if c.cap_round == rnd]
            if pts:
                movement[rnd] = sum(pts) / len(pts)

        # DSE uses diploma percentage, never FE CET percentile.
        student_score = student.score
        if historical is None:
            probability = 0.38
            cutoff_fit = 42.0
        else:
            gap = student_score - historical
            probability = logistic_from_gap(gap, scale=3.2)
            cutoff_fit = max(0.0, min(100.0, 50 + gap * 10))

        if student.diploma_branch and option.get("branch_name"):
            if student.diploma_branch.lower()[:6] in option["branch_name"].lower():
                probability = min(0.97, probability + 0.04)

        if not student.domicile:
            probability *= 0.88

        probability = max(0.02, min(0.97, probability))

        branch_match = 100.0 if student.preferred_branch and student.preferred_branch.lower() in (option.get("branch_name") or "").lower() else 68.0
        location_pref = 85.0 if option.get("city") == student.preferred_location else 55.0
        college_pref = 75.0
        movement_score = 72.0
        if movement:
            values = [movement[k] for k in sorted(movement)]
            if len(values) >= 2 and values[-1] < values[0]:
                movement_score = 80.0

        factors = {
            "branch_match": branch_match,
            "college_preference": college_pref,
            "historical_cutoff_fit": round(cutoff_fit, 1),
            "cap_movement_trend": movement_score,
            "location_preference": location_pref,
            "admission_probability": round(probability * 100, 1),
            "engine": self.admission_type,
            "score_type": "diploma_percentage",
            "disclaimer": "Estimate based on historical DSE data. Not an admission guarantee.",
        }

        return OptionPrediction(
            college_id=option["college_id"],
            college_name=option["college_name"],
            branch_id=option["branch_id"],
            branch_name=option["branch_name"],
            city=option.get("city", ""),
            college_type=option.get("college_type", ""),
            cap_round=cap_round,
            historical_cutoff=historical,
            student_score=student_score,
            probability=round(probability, 4),
            risk=band_from_probability(probability),
            model_version=self.model_version,
            is_demo=bool(option.get("is_demo", True)),
            movement=movement,
            factors=factors,
        )
