from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlmodel import Session, func, select

from common.db import get_session
from common.models import Alert

from ...dependencies import require_workspace_access, token_id_for
from ...pagination import paginate
from ...schema import WorkspaceCtx

router = APIRouter()

VALID_STATUS = {"new", "acknowledged", "investigating", "resolved", "false_positive"}


class StatusUpdate(BaseModel):
    status: str


# ---- list, filtered by tab (status) + paginated --------------------------
@router.get("/alerts")
def list_alerts(
    status: Optional[str] = Query(default=None),
    before_id: Optional[int] = Query(default=None, ge=1),
    limit: int = Query(default=50, ge=1, le=200),
    ctx: WorkspaceCtx = Depends(require_workspace_access),
    session: Session = Depends(get_session),
):
    tid = token_id_for(session, ctx.auth_token)
    stmt = select(Alert).where(Alert.token_id == tid)
    if status and status != "all":
        if status not in VALID_STATUS:
            raise HTTPException(status_code=422, detail="invalid status")
        stmt = stmt.where(Alert.status == status)
    return paginate(session, stmt, Alert, before_id, limit)


# ---- the tab numbers (New 142, Acknowledged 58, ...) ---------------------
# NOTE: must be declared BEFORE /alerts/{alert_id} so "counts" isn't taken as an id.
@router.get("/alerts/counts")
def alert_counts(
    ctx: WorkspaceCtx = Depends(require_workspace_access),
    session: Session = Depends(get_session),
):
    tid = token_id_for(session, ctx.auth_token)
    rows = session.exec(
        select(Alert.status, func.count())
        .where(Alert.token_id == tid)
        .group_by(Alert.status)
    ).all()
    counts = {s: 0 for s in VALID_STATUS}
    for status_value, n in rows:
        counts[status_value] = n
    counts["all"] = sum(counts.values())
    return counts


# ---- one alert for the detail modal --------------------------------------
@router.get("/alerts/{alert_id}")
def get_alert(
    alert_id: int,
    ctx: WorkspaceCtx = Depends(require_workspace_access),
    session: Session = Depends(get_session),
):
    tid = token_id_for(session, ctx.auth_token)
    alert = session.get(Alert, alert_id)
    if alert is None or alert.token_id != tid:
        raise HTTPException(status_code=404, detail="alert not found")
    # v1 simple: the alert itself is the single "matched event".
    # Later: correlate from logs by src_ip + time window.
    return {"alert": alert, "matched_events": [alert]}


# ---- change status (SOC admin only) --------------------------------------
@router.patch("/alerts/{alert_id}/status")
def set_alert_status(
    alert_id: int,
    payload: StatusUpdate,
    ctx: WorkspaceCtx = Depends(require_workspace_access),
    session: Session = Depends(get_session),
):
    if ctx.role != "SOC_ADMIN":
        raise HTTPException(status_code=403, detail="Only the SOC admin can change status")
    if payload.status not in VALID_STATUS:
        raise HTTPException(status_code=422, detail="invalid status")
    tid = token_id_for(session, ctx.auth_token)
    alert = session.get(Alert, alert_id)
    if alert is None or alert.token_id != tid:
        raise HTTPException(status_code=404, detail="alert not found")
    alert.status = payload.status
    session.add(alert)
    session.commit()
    return {"id": alert_id, "status": payload.status}