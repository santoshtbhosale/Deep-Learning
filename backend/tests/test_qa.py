import os

os.environ["DATABASE_URL"] = "sqlite:///./test_capai_qa.db"
os.environ["OTP_TEST_MODE"] = "true"
os.environ["PAYMENT_TEST_MODE"] = "true"
os.environ["SECRET_KEY"] = "qa-secret"
os.environ["ENVIRONMENT"] = "development"

from app.config import get_settings

get_settings.cache_clear()

from fastapi.testclient import TestClient

from app.database import Base, SessionLocal, engine
from app.main import app
from app.seed import seed_if_empty

Base.metadata.create_all(bind=engine)
_db = SessionLocal()
try:
    seed_if_empty(_db)
finally:
    _db.close()

client = TestClient(app)


def _auth(mobile: str) -> dict:
    sent = client.post("/api/auth/send-otp", json={"mobile": mobile})
    otp = sent.json()["dev_otp"]
    token = client.post(
        "/api/auth/verify-otp", json={"mobile": mobile, "otp": otp, "consent": True}
    ).json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_unauthenticated_routes_are_protected():
    assert client.get("/api/auth/me").status_code == 401
    assert client.get("/api/admin/analytics").status_code == 401
    assert client.post("/api/premium/order").status_code == 401
    assert client.get("/api/catalog/colleges?admission_type=FE").status_code == 401
    assert client.get("/api/docs").status_code == 200


def test_consent_required():
    client.post("/api/auth/send-otp", json={"mobile": "9000000001"})
    r = client.post("/api/auth/verify-otp", json={"mobile": "9000000001", "otp": "123456", "consent": False})
    assert r.status_code == 400


def test_student_cannot_access_admin():
    headers = _auth("9000000002")
    r = client.get("/api/admin/analytics", headers=headers)
    assert r.status_code == 403


def test_idor_analysis_belongs_to_owner():
    h1 = _auth("9000000003")
    h2 = _auth("9000000004")
    client.post(
        "/api/profile/fe",
        headers=h1,
        json={"cet_percentile": 80, "category": "OPEN", "gender": "Male", "domicile": True},
    )
    a = client.post("/api/analyses", headers=h1, json={"admission_type": "FE", "cap_round": 3, "max_options": 10})
    aid = a.json()["id"]
    assert client.get(f"/api/analyses/{aid}", headers=h2).status_code == 404


def test_patch_does_not_reset_cap_round():
    headers = _auth("9000000005")
    client.post(
        "/api/profile/fe",
        headers=headers,
        json={"cet_percentile": 81, "category": "OPEN", "gender": "Male", "domicile": True},
    )
    a = client.post("/api/analyses", headers=headers, json={"admission_type": "FE", "cap_round": 3, "max_options": 40})
    aid = a.json()["id"]
    patched = client.patch(
        f"/api/analyses/{aid}",
        headers=headers,
        json={"preferred_branch": "Computer Engineering", "max_options": 30},
    )
    assert patched.status_code == 200
    body = patched.json()
    assert body["cap_round"] == 3
    assert body["max_options"] == 30
    assert body["preferred_branch"] == "Computer Engineering"


def test_cannot_mix_dse_branch_into_fe_analysis():
    headers = _auth("9000000006")
    client.post(
        "/api/profile/fe",
        headers=headers,
        json={"cet_percentile": 82, "category": "OPEN", "gender": "Female", "domicile": True},
    )
    a = client.post("/api/analyses", headers=headers, json={"admission_type": "FE", "cap_round": 1, "max_options": 10})
    aid = a.json()["id"]
    colleges = client.get("/api/catalog/colleges?admission_type=FE", headers=headers).json()
    dse_branches = client.get("/api/catalog/branches?admission_type=DSE", headers=headers).json()
    mixed = client.put(
        f"/api/analyses/{aid}/options",
        headers=headers,
        json={"items": [{"college_id": colleges[0]["college_id"], "branch_id": dse_branches[0]["branch_id"]}]},
    )
    assert mixed.status_code == 400


def test_cutoff_lookup_rejects_cross_engine_branch():
    headers = _auth("9000000007")
    dse_branches = client.get("/api/catalog/branches?admission_type=DSE", headers=headers).json()
    colleges = client.get("/api/catalog/colleges?admission_type=FE", headers=headers).json()
    r = client.get(
        f"/api/catalog/cutoff?admission_type=FE&college_id={colleges[0]['college_id']}&branch_id={dse_branches[0]['branch_id']}&cap_round=1",
        headers=headers,
    )
    assert r.status_code == 400


def test_demo_flags_and_predictions_are_estimates():
    headers = _auth("9000000008")
    client.post(
        "/api/profile/dse",
        headers=headers,
        json={
            "diploma_branch": "Computer",
            "diploma_percentage": 88.1,
            "category": "OPEN",
            "gender": "Male",
            "domicile": True,
        },
    )
    a = client.post("/api/analyses", headers=headers, json={"admission_type": "DSE", "cap_round": 2, "max_options": 10})
    aid = a.json()["id"]
    colleges = client.get("/api/catalog/colleges?admission_type=DSE", headers=headers).json()
    branches = client.get("/api/catalog/branches?admission_type=DSE", headers=headers).json()
    assert all(c.get("is_demo") for c in colleges)
    client.put(
        f"/api/analyses/{aid}/options",
        headers=headers,
        json={"items": [{"college_id": colleges[0]["college_id"], "branch_id": branches[0]["branch_id"]}]},
    )
    pred = client.post(f"/api/analyses/{aid}/predict", headers=headers)
    assert pred.status_code == 200
    data = pred.json()
    assert data["is_demo"] is True
    assert "guarantee" not in data["disclaimer"].lower() or "not" in data["disclaimer"].lower()
    assert data["items"][0]["student_score"] == 88.1
    assert data["items"][0]["model_version"].startswith("dse-")
    rec = client.get(f"/api/analyses/{aid}/recommended", headers=headers)
    assert rec.status_code == 402


def test_practice_does_not_overwrite_selected_round():
    headers = _auth("9000000009")
    client.post(
        "/api/profile/fe",
        headers=headers,
        json={"cet_percentile": 91, "category": "OPEN", "gender": "Male", "domicile": True},
    )
    a = client.post("/api/analyses", headers=headers, json={"admission_type": "FE", "cap_round": 2, "max_options": 10})
    aid = a.json()["id"]
    colleges = client.get("/api/catalog/colleges?admission_type=FE", headers=headers).json()
    branches = client.get("/api/catalog/branches?admission_type=FE", headers=headers).json()
    client.put(
        f"/api/analyses/{aid}/options",
        headers=headers,
        json={"items": [{"college_id": colleges[0]["college_id"], "branch_id": branches[0]["branch_id"]}]},
    )
    order = client.post("/api/premium/order", headers=headers).json()
    client.post("/api/premium/verify", headers=headers, json={"order_id": order["order_id"]})
    practice = client.get(f"/api/analyses/{aid}/practice?cap_round=4", headers=headers)
    assert practice.status_code == 200
    assert "Not Official" in practice.json()["label"]
    saved = client.get(f"/api/analyses/{aid}", headers=headers).json()
    assert saved["cap_round"] == 2


def test_security_headers_present():
    r = client.get("/api/health")
    assert r.headers.get("X-Content-Type-Options") == "nosniff"
    assert r.headers.get("X-Frame-Options") == "DENY"


def test_discover_is_free_and_keeps_fe_dse_separate():
    headers = _auth("9000000010")
    client.post(
        "/api/profile/fe",
        headers=headers,
        json={"cet_percentile": 87.45, "category": "OPEN", "gender": "Male", "domicile": True, "location": "Pune"},
    )
    a = client.post(
        "/api/analyses",
        headers=headers,
        json={
            "admission_type": "FE",
            "cap_round": 1,
            "max_options": 20,
            "preferred_branch": "Computer Engineering",
            "preferred_location": "Pune",
        },
    )
    aid = a.json()["id"]
    disc = client.get(f"/api/analyses/{aid}/discover", headers=headers)
    assert disc.status_code == 200
    body = disc.json()
    assert body["count"] <= 20
    assert body["colleges"]
    for item in body["colleges"]:
        assert not str(item["branch_id"]).startswith("DSE")
        assert "probability" not in item
        assert "chance_label" in item
        assert "simple_reason" in item
    rec = client.get(f"/api/analyses/{aid}/recommended", headers=headers)
    assert rec.status_code == 402

    dse_headers = _auth("9000000011")
    client.post(
        "/api/profile/dse",
        headers=dse_headers,
        json={
            "diploma_branch": "Computer",
            "diploma_percentage": 86.2,
            "category": "OBC",
            "gender": "Female",
            "domicile": True,
        },
    )
    dse_a = client.post(
        "/api/analyses",
        headers=dse_headers,
        json={"admission_type": "DSE", "cap_round": 1, "max_options": 10, "preferred_branch": "Information Technology"},
    )
    dse_id = dse_a.json()["id"]
    dse_disc = client.get(f"/api/analyses/{dse_id}/discover", headers=dse_headers)
    assert dse_disc.status_code == 200
    for item in dse_disc.json()["colleges"]:
        assert str(item["branch_id"]).startswith("DSE")
        assert "probability" not in item
