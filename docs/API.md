# CAP AI API

Base URL: `/api`

Interactive docs: `/api/docs`

## Auth
- `POST /auth/send-otp` `{ mobile }`
- `POST /auth/verify-otp` `{ mobile, otp, consent }`
- `GET /auth/me`
- `POST /auth/consent`
- `POST /auth/delete-account`

## Profile
- `POST /profile/fe`
- `POST /profile/dse`
- `GET /profile/current?admission_type=FE|DSE`

## Catalog
- `GET /catalog/meta`
- `GET /catalog/colleges`
- `GET /catalog/branches?admission_type=`
- `GET /catalog/cutoff`
- `GET /catalog/rules`

## Analyses
- `POST /analyses`
- `GET /analyses`
- `GET /analyses/{id}`
- `PATCH /analyses/{id}`
- `PUT /analyses/{id}/options`
- `POST /analyses/{id}/predict`
- `GET /analyses/{id}/risk`
- `GET /analyses/{id}/recommended` (Premium)
- `POST /analyses/{id}/reorder` (Premium)
- `GET /analyses/{id}/compare-rounds` (Premium)
- `GET /analyses/{id}/decision-simulator` (Premium)
- `GET /analyses/{id}/seat-movement` (Premium)
- `GET /analyses/{id}/alternatives` (Premium)
- `POST /analyses/{id}/add-option`
- `GET /analyses/{id}/practice` (Premium)
- `POST /analyses/{id}/save`
- `GET /analyses/{id}/report.pdf` (Premium)

## Premium
- `GET /premium/plan`
- `POST /premium/order`
- `POST /premium/verify` — **server-side verification required**
- `GET /premium/status`

## Admin
- `GET /admin/analytics`
- `GET /admin/model-validation`
- `POST /admin/settings/price`
- `POST /admin/import/{dataset}`
- `GET /admin/audit`

FE and DSE engines are registered separately in `app/engines/registry.py`. Do not mix cutoff tables.
