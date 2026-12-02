from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, Query
from sqlalchemy import cast, Date

from sqlmodel import Session, func, select

from common.db import get_session
from common.models import Alert

from ...dependencies import require_workspace_access, token_id_for
from ...schema import WorkspaceCtx

router = APIRouter()


def _display_name(group: str) -> str:
    return group.replace("_", " ").replace("-", " ").strip().title()


def _primary_group(rule_groups: list[str] | None) -> str:
    if not rule_groups:
        return "Uncategorized"
    return _display_name(rule_groups[0])


@router.get("/dashboard")
def get_dashboard_statistics(
    ctx: WorkspaceCtx = Depends(require_workspace_access),
    session: Session = Depends(get_session),
):
    tid = token_id_for(session, ctx.auth_token)

    status_rows = session.exec(
        select(Alert.status, func.count())
        .where(Alert.token_id == tid)
        .group_by(Alert.status)
    ).all()

    status_counts: dict[str, int] = {}
    for status, count in status_rows:
        key = status.lower()
        status_counts[key] = status_counts.get(key, 0) + count

    group_rows = session.exec(
        select(Alert.rule_groups, func.count())
        .where(Alert.token_id == tid)
        .group_by(Alert.rule_groups)
    ).all()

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
    ctx: WorkspaceCtx = Depends(require_workspace_access),
    session: Session = Depends(get_session),
):
    tid = token_id_for(session, ctx.auth_token)
    cutoff = datetime.now(timezone.utc) - timedelta(days=days)

    rows = session.exec(
        select(
            cast(Alert.event_time, Date).label("day"),
            func.count().label("count"),
        )
        .where(Alert.token_id == tid, Alert.event_time >= cutoff)
        .group_by("day")
        .order_by("day")
    ).all()

    day_map: dict[str, int] = {r[0].isoformat(): r[1] for r in rows if r[0]}

    points = []
    current = cutoff.date()
    end = datetime.now(timezone.utc).date()
    while current <= end:
        iso = current.isoformat()
        points.append({"date": iso, "count": day_map.get(iso, 0)})
        current += timedelta(days=1)

    return {"days": days, "timeline": points}
