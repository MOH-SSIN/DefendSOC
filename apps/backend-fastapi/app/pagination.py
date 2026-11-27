from typing import Optional

from sqlalchemy import or_
from sqlmodel import Session


def _like_escape(q: str) -> str:
    return q.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def paginate(
    session: Session,
    stmt,
    model,
    before_id: Optional[int],
    limit: int,
    q: Optional[str] = None,
    search_cols=(),
):
    if q and search_cols:
        pattern = f"%{_like_escape(q)}%"
        stmt = stmt.where(or_(*[c.ilike(pattern, escape="\\") for c in search_cols]))
    if before_id is not None:
        stmt = stmt.where(model.id < before_id)
    rows = session.exec(stmt.order_by(model.id.desc()).limit(limit + 1)).all()
    has_more = len(rows) > limit
    items = rows[:limit]
    return {"items": items, "next_before_id": items[-1].id if has_more else None}