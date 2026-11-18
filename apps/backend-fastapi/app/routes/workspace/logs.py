from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import defer
from sqlmodel import Session, select

from common.db import get_session
from common.models import Log

from ...dependencies import require_workspace_access, token_id_for
from ...pagination import paginate
from ...schemas import WorkspaceCtx

router = APIRouter()


@router.get("/logs")
def get_logs(
    q: Optional[str] = Query(default=None, min_length=2, max_length=100),
    before_id: Optional[int] = Query(default=None, ge=1),
    limit: int = Query(default=50, ge=1, le=200),
    ctx: WorkspaceCtx = Depends(require_workspace_access),
    session: Session = Depends(get_session),
):
    if ctx.role not in ("soc_admin", "soc_analyst"):
        raise HTTPException(status_code=403, detail="Insufficient permissions")
    tid = token_id_for(session, ctx.auth_token)
    stmt = select(Log).options(defer(Log.event)).where(Log.token_id == tid)
    return paginate(session, stmt, Log, before_id, limit, q, [Log.full_log])