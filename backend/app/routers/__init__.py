from fastapi import APIRouter

from app.routers import admin, analysis, auth, catalog, dashboard, legal, premium, profile

router = APIRouter()
