# CAP AI

**AI-Powered Admission Decision Simulator** for Maharashtra engineering CAP (FE and DSE, 2026–27).

CAP AI is an **independent admission guidance platform**. It is **not** an official Government / CET Cell application.

> You choose the colleges. We help you make the smarter CAP decision.

Free = Know Your Chances. Premium = Know What To Do.

Admission predictions are **estimates**. They **do not guarantee admission**.

## Architecture

- Frontend: Next.js (TypeScript), Times New Roman, PWA manifest
- Backend: FastAPI (Python)
- Database: PostgreSQL in production; SQLite works for local development
- Auth: Mobile OTP (JWT). TEST MODE is explicit.
- Payments: Razorpay with **server-side** verification (test mode when keys are absent)
- AI: Separate **FE** and **DSE** engines (`app/engines/`). Do not mix datasets.

## 1. Installation

```bash
# Backend
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

# Frontend
cd ../frontend
npm install
```

Copy `.env.example` to `backend/.env` and `frontend/.env.local` as needed.

## 2. Environment setup

See `.env.example`. Never commit secrets. Never put Razorpay/Twilio secrets in frontend code.

Important flags:

- `OTP_TEST_MODE=true` — development OTP only. Production must set this `false` and configure `SMS_PROVIDER`.
- `PAYMENT_TEST_MODE=true` — verifies an existing server order without a live gateway.
- `DATA_IS_DEMO=true` — seeded cutoffs are labelled DEMO.

## 3. Database setup

Local (SQLite, default):

```bash
cd backend
uvicorn app.main:app --reload --port 8000
```

Tables are created on startup and DEMO data is seeded if empty.

PostgreSQL:

```bash
docker compose up db -d
export DATABASE_URL=postgresql://capai:capai@localhost:5432/capai
cd backend
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

`app.database.Base.metadata.create_all` still runs at startup for a smooth first boot.

## 4. Development server

Terminal 1:

```bash
cd backend && uvicorn app.main:app --reload --port 8000
```

Terminal 2:

```bash
cd frontend && npm run dev
```

Open http://localhost:3000

API docs: http://localhost:8000/api/docs

## 5. Production build

```bash
cd frontend && npm run build && npm start
cd backend && uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Or `docker compose up --build`.

Use HTTPS at the reverse proxy. Set a strong `SECRET_KEY`. Disable OTP and payment test modes.

## 6. Admin login setup

1. Set `ADMIN_MOBILE` (default `9999999999`).
2. Send OTP to that number. In TEST MODE use `OTP_TEST_CODE` (default `123456`).
3. The user is created with `role=admin`.
4. Open `/admin`.

## 7. Data import process

Seeded colleges/cutoffs are **DEMO** and must not be presented as official.

Admin → CSV import (audit logged), or:

`POST /api/admin/import/fe_cutoffs` with a CSV matching `backend/data/sample_fe_cutoffs.csv`.

Datasets: `fe_cutoffs`, `dse_cutoffs`, `colleges`, `branches`, `fe_seat_matrix`, `dse_seat_matrix`, `cap_rules`.

Keep FE and DSE files separate. Set `is_demo=false` only for official sourced files.

## 8. Payment test mode

With `PAYMENT_TEST_MODE=true` (or missing Razorpay secrets):

1. Client calls `POST /api/premium/order` (row stored as `created`).
2. Client calls `POST /api/premium/verify` with that `order_id`.
3. Backend verifies the order exists and then activates the subscription.

Frontend “payment succeeded” is **never** enough by itself.

Live Razorpay: set keys, `PAYMENT_TEST_MODE=false`. Checkout.js can be added; signature + `payment.fetch` are checked server-side.

Price is stored in `app_settings.premium_price_paise` (default 29900 = ₹299) and can be changed in Admin.

## 9. AI model setup

Engines live in `backend/app/engines/`:

- `FePredictionEngine` — CET/JEE percentile vs `fe_cutoffs`
- `DsePredictionEngine` — diploma percentage vs `dse_cutoffs`
- `RecommendationRanker` — weighted order (not probability-only)
- `register_engine()` — future Pharmacy / MBA / MCA modules

Heuristic v1 is shipped for demo. Replace with scikit-learn / XGBoost later **without mixing FE and DSE tables**. Admin → Prediction vs Actual uses `model_evaluations`.

Run tests:

```bash
cd backend
pytest -q
```

## Product rules

- The student is the final decision maker.
- Never auto-submit official CAP forms.
- Never display “Guaranteed Admission”.
- Always show the historical-estimate disclaimer on prediction pages.
