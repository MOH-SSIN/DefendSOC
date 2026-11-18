from fastapi import APIRouter, Depends
from sqlmodel import Session, select

from common.db import get_session
from common.models import Alert

from ...dependencies import require_workspace_access, token_id_for
from ...schemas import WorkspaceCtx

router = APIRouter()


@router.get("/alerts")
def get_alerts(
    ctx: WorkspaceCtx = Depends(require_workspace_access),
    session: Session = Depends(get_session),
):
    tid = token_id_for(session, ctx.auth_token)
    rows = session.exec(
        select(Alert).where(Alert.token_id == tid).order_by(Alert.id.desc()).limit(50)
    ).all()
    return {"items": rows}