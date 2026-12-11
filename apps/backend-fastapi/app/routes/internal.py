from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select

from common.db import get_session
from common.models import AuthToken

from ..dependencies import evict_user, evict_users_of_an_removed_workspace, require_internal

router = APIRouter(prefix="/api/internal", dependencies=[Depends(require_internal)])


@router.post("/auth-token", status_code=201)
def add_auth_token(payload: dict, session: Session = Depends(get_session)):
    token = payload.get("authToken")
    if not isinstance(token, str) or not token:
        raise HTTPException(status_code=422, detail="authToken is required")
    if session.exec(select(AuthToken).where(AuthToken.token == token)).first():
        raise HTTPException(status_code=409, detail="Token already exists")
    obj = AuthToken(token=token)
    session.add(obj)
    session.commit()
    return {"status": "created"}


@router.delete("/auth-token")
def delete_auth_token(payload: dict, session: Session = Depends(get_session)):
    token = payload.get("authToken")
    if not isinstance(token, str) or not token:
        raise HTTPException(status_code=422, detail="authToken is required")
    obj = session.exec(select(AuthToken).where(AuthToken.token == token)).first()
    if obj is None:
        raise HTTPException(status_code=404, detail="Token not found")
    session.delete(obj)
    session.commit()
    evict_users_of_an_removed_workspace(token)
    return {"status": "deleted"}


@router.post("/evict-membership")
def evict_membership(payload: dict):
    user_id = payload.get("userId")
    if not isinstance(user_id, str) or not user_id:
        raise HTTPException(status_code=422, detail="userId is required")
    return {"status": "evicted", "count": evict_user(user_id)}