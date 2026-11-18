from typing import Optional

from fastapi import APIRouter, Depends, Query

from sqlmodel import Session, func, select

from common.db import get_session
from common.models import Alert

from ..dependencies import require_workspace_access, token_id_for
from ..schemas import WorkspaceCtx

router = APIRouter()

@router.get("/dashboard")
def get_dashboard_statistics(
    ctx: WorkspaceCtx = Depends(require_workspace_access),
    session: Session = Depends(get_session),
):
    tid = token_id_for(session, ctx.auth_token)
    total_investigating = session.exec(
        select(func.count()).where(Alert.status == "investigating", Alert.token_id == tid)
    ).one()
    total_resolved = session.exec(
        select(func.count()).where(Alert.status == "resolved", Alert.token_id == tid)
    ).one()
    total_alerts = session.exec(
        select(func.count()).where(Alert.token_id == tid)
    ).one()
    return {
        "total_investigating_alerts": total_investigating,
        "total_resolved_alerts": total_resolved,
        "total_alerts": total_alerts,
    }