from fastapi import APIRouter

router = APIRouter(tags=["legal"])

PRIVACY = """
# Privacy Policy — CAP AI

CAP AI is an independent admission guidance platform. We do not sell personal student data.

## What we collect
- Mobile number for OTP authentication
- Student profile fields you submit (category, gender, domicile, scores)
- Selected college options and analyses
- Payment references from the gateway (never card numbers)

## What we do not do
- We do not expose mobile numbers, individual identity, category or percentile data to colleges or third parties without a lawful basis and consent.
- Admin analytics are aggregated.

## Retention and deletion
You may request account deletion from Settings. We retain only what is required for legal, security and payment audit purposes.

## Contact
Use in-app Help & Support. This policy should be reviewed by your legal counsel before production launch.
"""

TERMS = """
# Terms & Conditions — CAP AI

CAP AI provides estimates and decision-support tools for Maharashtra engineering CAP processes.

- Predictions are estimates, not guarantees of admission.
- CAP AI is not an official Government / CET Cell application unless an official partnership exists.
- You remain responsible for verifying official CAP notices and submitting your own option form.
- CAP AI will not automatically submit official CAP forms or change your final preferences without your action.
- Premium access is a season pass as configured in the admin panel. Payments are verified server-side.
"""


@router.get("/legal/privacy")
def privacy():
    return {"title": "Privacy Policy", "body": PRIVACY.strip()}


@router.get("/legal/terms")
def terms():
    return {"title": "Terms & Conditions", "body": TERMS.strip()}
