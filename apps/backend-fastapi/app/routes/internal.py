from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select

from common.db import get_session
from common.models import AuthToken

from ..dependencies import require_internal

router = APIRouter(prefix="/api/v1/internal", dependencies=[Depends(require_internal)])


@router.post("/auth-token", status_code=201)
def add_auth_token(payload: dict, session: Session = Depends(get_session)):
    token = payload.get("authToken")
    if not isinstance(token, str) or not token:
        raise HTTPException(status_code=422, detail="authToken is required")
    if session.exec(select(AuthToken).where(AuthToken.token_hash == token)).first():
        raise HTTPException(status_code=409, detail="Token already exists")
    obj = AuthToken(token_hash=token)
    session.add(obj)
    session.commit()
    return {"status": "created"}


@router.delete("/auth-token")
def delete_auth_token(payload: dict, session: Session = Depends(get_session)):
    token = payload.get("authToken")
    if not isinstance(token, str) or not token:
        raise HTTPException(status_code=422, detail="authToken is required")
    obj = session.exec(select(AuthToken).where(AuthToken.token_hash == token)).first()
    if obj is None:
        raise HTTPException(status_code=404, detail="Token not found")
    session.delete(obj)
    session.commit()
    return {"status": "deleted"}