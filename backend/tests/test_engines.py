from app.engines.dse_engine import DsePredictionEngine
from app.engines.fe_engine import FePredictionEngine
from app.engines.base import CutoffPoint, StudentSnapshot
from app.engines.ranker import RecommendationRanker
from app.engines.registry import get_engine


def test_engines_are_separate():
    fe = get_engine("FE")
    dse = get_engine("DSE")
    assert fe.admission_type == "FE"
    assert dse.admission_type == "DSE"
    assert fe.model_version != dse.model_version
    assert isinstance(fe, FePredictionEngine)
    assert isinstance(dse, DsePredictionEngine)


def test_fe_does_not_use_diploma_percentage_as_score():
    student = StudentSnapshot(admission_type="FE", score=88.0, category="OPEN", preferred_branch="Computer Engineering")
    option = {
        "college_id": "PICT",
        "college_name": "PICT (DEMO)",
        "branch_id": "FE-CS",
        "branch_name": "Computer Engineering",
        "city": "Pune",
        "college_type": "Private",
        "is_demo": True,
    }
    cutoffs = [
        CutoffPoint(2024, 1, "PICT", "FE-CS", "OPEN", 90.0),
        CutoffPoint(2024, 2, "PICT", "FE-CS", "OPEN", 88.5),
    ]
    pred = FePredictionEngine().predict_option(student, option, cutoffs, 1)
    assert pred.student_score == 88.0
    assert pred.historical_cutoff == 90.0
    assert pred.factors["engine"] == "FE"


def test_dse_uses_diploma_percentage_not_cet():
    student = StudentSnapshot(
        admission_type="DSE",
        score=84.5,
        category="OPEN",
        diploma_branch="Computer",
        preferred_branch="Computer Engineering",
    )
    option = {
        "college_id": "PICT",
        "college_name": "PICT (DEMO)",
        "branch_id": "DSE-CS",
        "branch_name": "Computer Engineering",
        "city": "Pune",
        "college_type": "Private",
        "is_demo": True,
    }
    cutoffs = [CutoffPoint(2024, 1, "PICT", "DSE-CS", "OPEN", 86.0)]
    pred = DsePredictionEngine().predict_option(student, option, cutoffs, 1)
    assert pred.student_score == 84.5
    assert pred.factors["score_type"] == "diploma_percentage"
    assert pred.factors["engine"] == "DSE"


def test_ranker_not_probability_only():
    from app.engines.base import OptionPrediction

    student = StudentSnapshot(admission_type="FE", score=90, preferred_branch="Civil Engineering")
    high_prob = OptionPrediction(
        college_id="A",
        college_name="A",
        branch_id="FE-CS",
        branch_name="Computer Engineering",
        city="Mumbai",
        college_type="Private",
        cap_round=1,
        historical_cutoff=70,
        student_score=90,
        probability=0.95,
        risk="good",
        model_version="x",
        is_demo=True,
        factors={
            "branch_match": 40,
            "college_preference": 40,
            "historical_cutoff_fit": 90,
            "cap_movement_trend": 50,
            "location_preference": 40,
            "admission_probability": 95,
        },
    )
    preferred = OptionPrediction(
        college_id="B",
        college_name="B",
        branch_id="FE-CE",
        branch_name="Civil Engineering",
        city="Pune",
        college_type="Government",
        cap_round=1,
        historical_cutoff=88,
        student_score=90,
        probability=0.55,
        risk="moderate",
        model_version="x",
        is_demo=True,
        factors={
            "branch_match": 100,
            "college_preference": 90,
            "historical_cutoff_fit": 70,
            "cap_movement_trend": 80,
            "location_preference": 90,
            "admission_probability": 55,
        },
    )
    r = RecommendationRanker()
    s1, _ = r.score_option(high_prob, student, strategy="dream")
    s2, _ = r.score_option(preferred, student, strategy="dream")
    assert s2 >= s1
