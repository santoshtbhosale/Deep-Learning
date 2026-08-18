from __future__ import annotations

from typing import Any

from app.engines.base import OptionPrediction, StudentSnapshot


class RecommendationRanker:
    """Weighted preference ranking — not probability-only.

    Weights can later be tuned per admission type without mixing FE/DSE datasets.
    """

    WEIGHTS = {
        "branch_match": 0.18,
        "college_preference": 0.12,
        "historical_cutoff_fit": 0.16,
        "cap_movement_trend": 0.10,
        "admission_probability": 0.22,
        "location_preference": 0.12,
        "student_priority": 0.10,
    }

    def score_option(
        self,
        pred: OptionPrediction,
        student: StudentSnapshot,
        student_priority: float = 70.0,
        strategy: str = "balanced",
    ) -> tuple[float, dict[str, Any]]:
        f = pred.factors
        components = {
            "branch_match": float(f.get("branch_match", 70)),
            "college_preference": float(f.get("college_preference", 70)),
            "historical_cutoff_fit": float(f.get("historical_cutoff_fit", 50)),
            "cap_movement_trend": float(f.get("cap_movement_trend", 60)),
            "admission_probability": float(f.get("admission_probability", pred.probability * 100)),
            "location_preference": float(f.get("location_preference", 60)),
            "student_priority": student_priority,
        }
        weights = dict(self.WEIGHTS)
        if strategy == "dream":
            weights["admission_probability"] = 0.10
            weights["college_preference"] = 0.22
            weights["branch_match"] = 0.22
        elif strategy == "safe":
            weights["admission_probability"] = 0.40
            weights["historical_cutoff_fit"] = 0.22
            weights["college_preference"] = 0.06

        total_w = sum(weights.values())
        overall = sum(components[k] * weights[k] for k in weights) / total_w
        why = {
            **{k: round(v, 1) for k, v in components.items()},
            "overall_score": round(overall, 1),
            "strategy": strategy,
            "engine": student.admission_type,
        }
        return round(overall, 2), why
