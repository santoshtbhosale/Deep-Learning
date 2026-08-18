import os

os.environ["DATABASE_URL"] = "sqlite:///./test_capai.db"
os.environ["OTP_TEST_MODE"] = "true"
os.environ["PAYMENT_TEST_MODE"] = "true"
os.environ["SECRET_KEY"] = "test-secret"

from app.config import get_settings

get_settings.cache_clear()

from fastapi.testclient import TestClient

from app.database import Base, SessionLocal, engine
from app.main import app
from app.seed import seed_if_empty

Base.metadata.drop_all(bind=engine)
Base.metadata.create_all(bind=engine)
_db = SessionLocal()
try:
    seed_if_empty(_db)
finally:
    _db.close()

client = TestClient(app)


def test_health():
    r = client.get("/api/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


def test_otp_and_fe_flow():
    sent = client.post("/api/auth/send-otp", json={"mobile": "9876543210"})
    assert sent.status_code == 200
    assert sent.json()["test_mode"] is True
    otp = sent.json()["dev_otp"]
    auth = client.post("/api/auth/verify-otp", json={"mobile": "9876543210", "otp": otp, "consent": True})
    assert auth.status_code == 200
    token = auth.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    me = client.get("/api/auth/me", headers=headers)
    assert me.json()["public_id"].startswith("CAPAI-")
    fe = client.post(
        "/api/profile/fe",
        headers=headers,
        json={
            "cet_percentile": 87.45,
            "cet_rank": 12000,
            "category": "OPEN",
            "gender": "Male",
            "domicile": True,
            "location": "Pune",
        },
    )
    assert fe.status_code == 200
    a = client.post(
        "/api/analyses",
        headers=headers,
        json={"admission_type": "FE", "cap_round": 1, "max_options": 10, "preferred_branch": "Computer Engineering"},
    )
    assert a.status_code == 200
    aid = a.json()["id"]
    colleges = client.get("/api/catalog/colleges?admission_type=FE", headers=headers)
    branches = client.get("/api/catalog/branches?admission_type=FE", headers=headers)
    assert colleges.status_code == 200
    items = [
        {"college_id": colleges.json()[0]["college_id"], "branch_id": branches.json()[0]["branch_id"]},
        {"college_id": colleges.json()[1]["college_id"], "branch_id": branches.json()[0]["branch_id"]},
    ]
    saved = client.put(f"/api/analyses/{aid}/options", headers=headers, json={"items": items})
    assert saved.status_code == 200
    pred = client.post(f"/api/analyses/{aid}/predict", headers=headers)
    assert pred.status_code == 200
    assert "summary" in pred.json()
    rec = client.get(f"/api/analyses/{aid}/recommended", headers=headers)
    assert rec.status_code == 402
    order = client.post("/api/premium/order", headers=headers)
    assert order.status_code == 200
    verify = client.post("/api/premium/verify", headers=headers, json={"order_id": order.json()["order_id"]})
    assert verify.status_code == 200
    rec2 = client.get(f"/api/analyses/{aid}/recommended", headers=headers)
    assert rec2.status_code == 200
    assert rec2.json()["items"]


def test_dse_engine_not_fe():
    sent = client.post("/api/auth/send-otp", json={"mobile": "9123456780"})
    otp = sent.json()["dev_otp"]
    auth = client.post("/api/auth/verify-otp", json={"mobile": "9123456780", "otp": otp, "consent": True})
    token = auth.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    dse = client.post(
        "/api/profile/dse",
        headers=headers,
        json={
            "diploma_branch": "Computer",
            "diploma_percentage": 86.2,
            "category": "OBC",
            "gender": "Female",
            "domicile": True,
        },
    )
    assert dse.status_code == 200
    a = client.post("/api/analyses", headers=headers, json={"admission_type": "DSE", "cap_round": 2, "max_options": 10})
    aid = a.json()["id"]
    colleges = client.get("/api/catalog/colleges?admission_type=DSE", headers=headers).json()
    branches = client.get("/api/catalog/branches?admission_type=DSE", headers=headers).json()
    assert all(b["branch_id"].startswith("DSE") for b in branches)
    client.put(
        f"/api/analyses/{aid}/options",
        headers=headers,
        json={"items": [{"college_id": colleges[0]["college_id"], "branch_id": branches[0]["branch_id"]}]},
    )
    pred = client.post(f"/api/analyses/{aid}/predict", headers=headers)
    assert pred.status_code == 200
    item = pred.json()["items"][0]
    assert item["student_score"] == 86.2
