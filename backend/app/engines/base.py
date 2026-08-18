from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import Any, Literal

AdmissionType = Literal["FE", "DSE"]
ChanceBand = Literal["good", "moderate", "high_risk"]


@dataclass
class StudentSnapshot:
    admission_type: AdmissionType
    category: str = "OPEN"
    gender: str | None = None
    domicile: bool = True
    location: str | None = None
    preferred_branch: str | None = None
    preferred_location: str | None = None
    college_type: str | None = None
    hostel_required: bool = False
    score: float = 0.0  # CET percentile (FE) or diploma % (DSE)
    rank: int | None = None
    jee_percentile: float | None = None
    diploma_branch: str | None = None
    ews: bool = False
    tfws: bool = False
    home_university: str | None = None


@dataclass
class CutoffPoint:
    year: int
    cap_round: int
    college_id: str
    branch_id: str
    category: str
    cutoff: float


@dataclass
class OptionPrediction:
    college_id: str
    college_name: str
    branch_id: str
    branch_name: str
    city: str
    college_type: str
    cap_round: int
    historical_cutoff: float | None
    student_score: float
    probability: float
    risk: ChanceBand
    model_version: str
    is_demo: bool
    movement: dict[int, float] = field(default_factory=dict)
    factors: dict[str, Any] = field(default_factory=dict)


class AdmissionEngine(ABC):
    admission_type: AdmissionType
    model_version: str

    @abstractmethod
    def predict_option(
        self,
        student: StudentSnapshot,
        option: dict[str, Any],
        cutoffs: list[CutoffPoint],
        cap_round: int,
    ) -> OptionPrediction:
        raise NotImplementedError
