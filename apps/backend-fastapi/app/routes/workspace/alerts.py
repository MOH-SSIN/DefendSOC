from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import or_
from sqlmodel import Session, func, select

from common.db import get_session
from common.models import Alert

from ...dependencies import require_workspace_access, token_id_for, _like_escape
from ...schema import WorkspaceCtx, StatusUpdate
from ...config import SEVERITY_RANGES, VIEW_ROLES, WRITE_ROLES

router = APIRouter()

VALID_STATUS = {"new", "acknowledged", "investigating", "resolved", "false_positive"}

# Wazuh rule levels bucketed into the severities the UI filter offers.



# ---- list: tab (status) + search + severity + time, offset-paginated ------
@router.get("/alerts")
def list_alerts(
    status: Optional[str] = Query(default=None),
    q: Optional[str] = Query(default=None, min_length=2, max_length=100),
    severity: Optional[str] = Query(default=None),
    minutes: Optional[int] = Query(default=None, ge=1),
    page: int = Query(default=1, ge=1),
    per_page: int = Query(default=15, ge=1, le=200),
    ctx: WorkspaceCtx = Depends(require_workspace_access),
    session: Session = Depends(get_session),
):
    if ctx.role not in VIEW_ROLES:
        raise HTTPException(status_code=403, detail="Insufficient permissions")

    tid = token_id_for(session, ctx.auth_token)
    base = select(Alert).where(Alert.token_id == tid)

    if status and status != "all":
        if status not in VALID_STATUS:
            raise HTTPException(status_code=422, detail="invalid status")
        base = base.where(Alert.status == status)

    if q:
        pattern = f"%{_like_escape(q)}%"
        base = base.where(
            or_(
                Alert.rule_description.ilike(pattern, escape="\\"),
                Alert.src_ip.ilike(pattern, escape="\\"),
                Alert.rule_id.ilike(pattern, escape="\\"),
            )
        )

    if severity in SEVERITY_RANGES:
        lo, hi = SEVERITY_RANGES[severity]
        base = base.where(Alert.rule_level.between(lo, hi))

    if minutes:
        cutoff = datetime.now(timezone.utc) - timedelta(minutes=minutes)
        base = base.where(Alert.event_time >= cutoff)

    total = session.exec(
        select(func.count()).select_from(base.subquery())
    ).one()

    items = session.exec(
        base.order_by(Alert.id.desc())
        .offset((page - 1) * per_page)
        .limit(per_page)
    ).all()

    return {
        "items": items,
        "total": total,
        "page": page,
        "per_page": per_page,
        "pages": max(1, -(-total // per_page)),
    }


# ---- tab counts (New 4, Acknowledged 3, ...) -----------------------------
# NOTE: declared BEFORE /alerts/{alert_id} so "counts" isn't parsed as an id.
@router.get("/alerts/counts")
def alert_counts(
    ctx: WorkspaceCtx = Depends(require_workspace_access),
    session: Session = Depends(get_session),
) -> dict[str, int | dict[str, int]]:
    if ctx.role not in VIEW_ROLES:
        raise HTTPException(status_code=403, detail="Insufficient permissions")

    tid = token_id_for(session, ctx.auth_token)
    severity_columns = [
        func.count().filter(Alert.status == "new", Alert.rule_level.between(lo, hi)).label(severity)
        for severity, (lo, hi) in SEVERITY_RANGES.items()
    ]
    rows = session.exec(
        select(Alert.status, func.count(), *severity_columns)
        .where(Alert.token_id == tid)
        .group_by(Alert.status)
    ).all()
    counts = {s: 0 for s in VALID_STATUS}
    new_by_severity = dict.fromkeys(SEVERITY_RANGES, 0)
    for status_value, n, *severity_counts in rows:
        counts[status_value] = n
        if status_value == "new":
            new_by_severity.update(zip(SEVERITY_RANGES, severity_counts, strict=True))
    counts["all"] = sum(counts.values())
    return {**counts, "new_by_severity": new_by_severity}


# ---- one alert for the detail modal --------------------------------------
@router.get("/alerts/{alert_id}")
def get_alert(
    alert_id: int,
    ctx: WorkspaceCtx = Depends(require_workspace_access),
    session: Session = Depends(get_session),
):
    if ctx.role not in VIEW_ROLES:
        raise HTTPException(status_code=403, detail="Insufficient permissions")

    tid = token_id_for(session, ctx.auth_token)
    alert = session.get(Alert, alert_id)
    if alert is None or alert.token_id != tid:
        raise HTTPException(status_code=404, detail="alert not found")
    # v1 simple: the alert itself is the single "matched event".
    # Later: correlate from logs by src_ip + time window.
    return {"alert": alert, "matched_events": [alert]}


# ---- change status (SOC admin only) ----------------------------------
@router.patch("/alerts/{alert_id}/status")
def set_alert_status(
    alert_id: int,
    payload: StatusUpdate,
    ctx: WorkspaceCtx = Depends(require_workspace_access),
    session: Session = Depends(get_session),
):
    if ctx.role not in WRITE_ROLES:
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
