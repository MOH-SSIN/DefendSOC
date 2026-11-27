from fastapi import APIRouter

from . import alerts, dashboard, logs

router = APIRouter(prefix="/api/v1/workspace/{workspace_slug}")
router.include_router(logs.router)
router.include_router(dashboard.router)
router.include_router(alerts.router)