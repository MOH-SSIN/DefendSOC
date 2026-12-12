from datetime import datetime, timedelta, timezone
from typing import Optional, List

from fastapi import APIRouter, Depends, Query
from sqlalchemy import cast, Date, and_, or_

from sqlmodel import Session, func, select

from common.db import get_session
from common.models import Alert
from fastapi import HTTPException
from ...dependencies import require_workspace_access, token_id_for
from ...schema import WorkspaceCtx
from ...config import SEVERITY_RANGES, MAX_TIMELINE_DAYS

router = APIRouter()

def _display_name(group: str) -> str:
    return group.replace("_", " ").replace("-", " ").strip().title()

def _primary_group(rule_groups: list[str] | None) -> str:
    if not rule_groups:
        return "Uncategorized"
    return _display_name(rule_groups[0])


def _parse_range(
    date_from: Optional[str], date_to: Optional[str]
) -> tuple[Optional[datetime], Optional[datetime]]:
    try:
        start = datetime.fromisoformat(date_from) if date_from else None
        end = datetime.fromisoformat(date_to) if date_to else None
    except ValueError:
        raise HTTPException(status_code=422, detail="Invalid date format, expected ISO 8601")
    if start and start.tzinfo is None:
        start = start.replace(tzinfo=timezone.utc)
    if end and end.tzinfo is None:
        end = end.replace(tzinfo=timezone.utc)
    return start, end


def _severity_filter(severities: List[str]):
    conditions = []
    for sev in severities:
        rng = SEVERITY_RANGES.get(sev.lower())
        if rng:
            conditions.append(
                and_(Alert.rule_level >= rng[0], Alert.rule_level <= rng[1])
            )
    return or_(*conditions) if conditions else None

@router.get("/dashboard")
def get_dashboard_statistics(
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    severity: Optional[List[str]] = Query(default=None),
    ctx: WorkspaceCtx = Depends(require_workspace_access),
    session: Session = Depends(get_session),
):
    tid = token_id_for(session, ctx.auth_token)
    start, end = _parse_range(date_from, date_to)
    sev_cond = _severity_filter(severity) if severity else None

    base = select(Alert.status, func.count()).where(Alert.token_id == tid)
    if start:
        base = base.where(Alert.event_time >= start)
    if end:
        base = base.where(Alert.event_time <= end)
    if sev_cond is not None:
        base = base.where(sev_cond)

    status_rows = session.exec(base.group_by(Alert.status)).all()

    status_counts: dict[str, int] = {}
    for status, count in status_rows:
        key = status.lower()
        status_counts[key] = status_counts.get(key, 0) + count

    group_base = select(Alert.rule_groups, func.count()).where(Alert.token_id == tid)
    if start:
        group_base = group_base.where(Alert.event_time >= start)
    if end:
        group_base = group_base.where(Alert.event_time <= end)
    if sev_cond is not None:
        group_base = group_base.where(sev_cond)

    group_rows = session.exec(group_base.group_by(Alert.rule_groups)).all()

    type_counts: dict[str, int] = {}
    for rule_groups, count in group_rows:
        type_name = _primary_group(rule_groups)
        type_counts[type_name] = type_counts.get(type_name, 0) + count

    alert_types = sorted(
        [{"name": n, "count": c} for n, c in type_counts.items()],
        key=lambda x: x["count"],
        reverse=True,
    )

    return {
        "total_alerts": sum(status_counts.values()),
        "total_false_positive_alerts": status_counts.get("false_positive", 0),
        "total_investigating_alerts": status_counts.get("investigating", 0),
        "total_resolved_alerts": status_counts.get("resolved", 0),
        "alert_types": alert_types,
    }

@router.get("/dashboard/timeline")
def get_alert_timeline(
    days: int = Query(default=14, ge=1, le=90),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    severity: Optional[List[str]] = Query(default=None),
    ctx: WorkspaceCtx = Depends(require_workspace_access),
    session: Session = Depends(get_session),
):
    tid = token_id_for(session, ctx.auth_token)
    start, end = _parse_range(date_from, date_to)
    sev_cond = _severity_filter(severity) if severity else None

    if start and end:
        if end < start:
            raise HTTPException(status_code=422, detail="date_to must be after date_from")
        if (end - start).days > MAX_TIMELINE_DAYS:
            raise HTTPException(
                status_code=422,
                detail=f"Date range cannot exceed {MAX_TIMELINE_DAYS} days",
            )
        cutoff = start
        end_date = end
    else:
        cutoff = datetime.now(timezone.utc) - timedelta(days=days)
        end_date = datetime.now(timezone.utc)

    q = (
        select(
            cast(Alert.event_time, Date).label("day"),
            func.count().label("count"),
        )
        .where(
            Alert.token_id == tid,
            Alert.event_time >= cutoff,
            Alert.event_time <= end_date,
        )
    )
    if sev_cond is not None:
        q = q.where(sev_cond)

    rows = session.exec(
        q.group_by("day").order_by("day")
    ).all()

    day_map: dict[str, int] = {r[0].isoformat(): r[1] for r in rows if r[0]}

    points = []
    current = cutoff.date()
    final = end_date.date()
    while current <= final:
        iso = current.isoformat()
        points.append({"date": iso, "count": day_map.get(iso, 0)})
        current += timedelta(days=1)

    return {"days": (final - cutoff.date()).days, "timeline": points}
