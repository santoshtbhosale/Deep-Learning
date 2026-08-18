from __future__ import annotations

import math

from app.engines.base import ChanceBand


def band_from_probability(p: float) -> ChanceBand:
    if p >= 0.65:
        return "good"
    if p >= 0.40:
        return "moderate"
    return "high_risk"


def logistic_from_gap(gap: float, scale: float = 6.0) -> float:
    """Map score-minus-cutoff gap to (0,1). Positive gap = above historical cutoff."""
    return 1.0 / (1.0 + math.exp(-gap / scale))
