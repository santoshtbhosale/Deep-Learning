from app.engines.base import AdmissionEngine
from app.engines.dse_engine import DsePredictionEngine
from app.engines.fe_engine import FePredictionEngine

_ENGINES: dict[str, AdmissionEngine] = {
    "FE": FePredictionEngine(),
    "DSE": DsePredictionEngine(),
}


def get_engine(admission_type: str) -> AdmissionEngine:
    key = admission_type.upper()
    if key not in _ENGINES:
        raise ValueError(f"Unsupported admission type: {admission_type}")
    return _ENGINES[key]


def register_engine(admission_type: str, engine: AdmissionEngine) -> None:
    """Future modules (Pharmacy, MBA/MMS, MCA) register here without mixing datasets."""
    _ENGINES[admission_type.upper()] = engine
