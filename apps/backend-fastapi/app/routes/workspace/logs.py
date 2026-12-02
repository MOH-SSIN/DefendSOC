from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import or_
from sqlalchemy.orm import defer
from sqlmodel import Session, func, select

from common.db import get_session
from common.models import Log

from ...dependencies import require_workspace_access, token_id_for
from ...schema import WorkspaceCtx

router = APIRouter()


def _like_escape(q: str) -> str:
    return q.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


@router.get("/logs")
def get_logs(
    q: Optional[str] = Query(default=None, min_length=2, max_length=100),
    event_type: Optional[str] = Query(default=None),
    source: Optional[str] = Query(default=None),
    minutes: Optional[int] = Query(default=None, ge=1),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    per_page: int = Query(default=15, ge=1, le=200),
    ctx: WorkspaceCtx = Depends(require_workspace_access),
    session: Session = Depends(get_session),
):
    if ctx.role not in ("SOC_ADMIN", "SOC_ANALYST"):
        raise HTTPException(status_code=403, detail="Insufficient permissions")

    tid = token_id_for(session, ctx.auth_token)
    base = select(Log).options(defer(Log.event)).where(Log.token_id == tid)

    if q:
        pattern = f"%{_like_escape(q)}%"
        base = base.where(
            or_(
                Log.full_log.ilike(pattern, escape="\\"),
                Log.source.ilike(pattern, escape="\\"),
                Log.src_ip.ilike(pattern, escape="\\"),
                Log.username.ilike(pattern, escape="\\"),
            )
        )

    if event_type:
        base = base.where(Log.event_type == event_type)

    if source:
        base = base.where(Log.source == source)

    if date_from:
        try:
            dt_from = datetime.fromisoformat(date_from).replace(tzinfo=timezone.utc)
            base = base.where(Log.event_time >= dt_from)
        except ValueError:
            raise HTTPException(status_code=422, detail="Invalid date_from format")

    if date_to:
        try:
            dt_to = datetime.fromisoformat(date_to).replace(tzinfo=timezone.utc)
            base = base.where(Log.event_time <= dt_to)
        except ValueError:
            raise HTTPException(status_code=422, detail="Invalid date_to format")

    if minutes and not date_from and not date_to:
        cutoff = datetime.now(timezone.utc) - timedelta(minutes=minutes)
        base = base.where(Log.event_time >= cutoff)

    total = session.exec(
        select(func.count()).select_from(base.subquery())
    ).one()

    items = session.exec(
        base.order_by(Log.id.desc())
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


@router.get("/logs/filters")
def get_log_filters(
    ctx: WorkspaceCtx = Depends(require_workspace_access),
    session: Session = Depends(get_session),
):
    if ctx.role not in ("SOC_ADMIN", "SOC_ANALYST"):
        raise HTTPException(status_code=403, detail="Insufficient permissions")

    tid = token_id_for(session, ctx.auth_token)

    event_types = session.exec(
        select(Log.event_type)
        .where(Log.token_id == tid, Log.event_type.isnot(None))
        .distinct()
        .order_by(Log.event_type)
    ).all()

    sources = session.exec(
        select(Log.source)
        .where(Log.token_id == tid, Log.source.isnot(None))
        .distinct()
        .order_by(Log.source)
    ).all()

    return {
        "event_types": event_types,
        "sources": sources,
    }
