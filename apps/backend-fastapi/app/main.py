# import hmac
# import os
# from contextlib import asynccontextmanager
# from typing import Optional

# from requests import session

# import httpx
# from pydantic import BaseModel
# from fastapi import APIRouter, Cookie, Depends, FastAPI, Header, HTTPException
# from sqlmodel import Session, select, func
# from sqlalchemy import or_
# from sqlalchemy.orm import defer

# from database.db import get_session        
# from database.models import Alert, AuthToken, Log

# NESTJS_URL = os.environ["NESTJS_BACKEND_URL"]
# INTERNAL_SECRET = os.environ["INTERNAL_API_SECRET"]


# @asynccontextmanager
# async def lifespan(app: FastAPI):
#     app.state.http = httpx.AsyncClient(base_url=NESTJS_URL, timeout=5.0)
#     yield
#     await app.state.http.aclose()


# app = FastAPI(title="DefendSOC BACKEND FASTAPI", lifespan=lifespan)

# class WorkspaceCtx(BaseModel):
#     auth_token: str
#     role: str

# def require_internal(authorization: str = Header(default="")):
#     expected = f"Bearer {INTERNAL_SECRET}"
#     if not hmac.compare_digest(authorization, expected):
#         raise HTTPException(status_code=401, detail="Unauthorized")


# async def require_workspace_access(workspace_slug: str, access_token: str | None = Cookie(default=None),) -> WorkspaceCtx:
#     if not access_token:
#         raise HTTPException(status_code=401, detail="Missing access token")
#     try:
#         resp = await app.state.http.post(
#             "/api/internal/validate",
#             headers={"Authorization": f"Bearer {INTERNAL_SECRET}"},
#             json={"access_token": access_token, "workspace_slug": workspace_slug},
#         )
#     except httpx.HTTPError:
#         raise HTTPException(status_code=502, detail="Authorization service unavailable")

#     if resp.status_code == 401:
#         raise HTTPException(status_code=401, detail="Invalid access token")
#     if resp.status_code == 403:
#         raise HTTPException(status_code=403, detail="Not a workspace member")
#     if resp.status_code != 200:
#         raise HTTPException(status_code=502, detail="Authorization service error")
#     data = resp.json()
#     return WorkspaceCtx(auth_token=data["auth_token"], role=data["role"])


# @app.get("/api/v1/workspace/health")
# def health_check():
#     return {"status": "ok", "service": "logs | alerts", "version": "0.1.0"}

# def _like_escape(q: str) -> str:
#     return q.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")

# def paginate(session: Session, stmt, model, before_id: Optional[int], limit: int,
#              q: Optional[str] = None, search_cols=()):
#     if q and search_cols:
#         pattern = f"%{_like_escape(q)}%"
#         stmt = stmt.where(or_(*[c.ilike(pattern, escape="\\") for c in search_cols]))
#     if before_id is not None:
#         stmt = stmt.where(model.id < before_id)
#     rows = session.exec(stmt.order_by(model.id.desc()).limit(limit + 1)).all()
#     has_more = len(rows) > limit
#     items = rows[:limit]
#     return {"items": items, "next_before_id": items[-1].id if has_more else None}

# v1 = APIRouter(prefix="/api/v1/workspace/{workspace_slug}")


# @v1.get("/logs")
# def get_logs(
#     q: Optional[str] = Query(default=None, min_length=2, max_length=100),
#     before_id: Optional[int] = Query(default=None, ge=1),
#     limit: int = Query(default=50, ge=1, le=200),
#     ctx: WorkspaceCtx = Depends(require_workspace_access),
#     session: Session = Depends(get_session),
# ):
#     if ctx.role not in ("soc_admin", "soc_analyst"):
#         raise HTTPException(status_code=403, detail="Insufficient permissions")
#     stmt = select(Log).options(defer(Log.event)).where(Log.token_id == ctx.token_id)
#     return paginate(session, stmt, Log, before_id, limit, q, [Log.full_log])

# @v1.get("/dashboard")
# def get_dashboard_statistics(ctx: WorkspaceCtx = Depends(require_workspace_access), session: Session = Depends(get_session)):
#     statement = select(func.count()).where(Alert.alert_status == "investigating", Alert.token_id == ctx.token_id)
#     total_investigating_alerts = session.exec(statement).one()
#     statement = select(func.count()).where(Alert.alert_status == "Resolved", Alert.token_id == ctx.token_id)
#     total_resolved_alerts = session.exec(statement).one()
#     statement = select(func.count()).where(Alert.token_id == ctx.token_id)
#     total_alerts = session.exec(statement).one()
#     return {"total_investigating_alerts": total_investigating_alerts, "total_resolved_alerts": total_resolved_alerts, "total_alerts": total_alerts}

# @v1.get("/alerts")
# async def get_alerts(workspace: WorkspaceCtx = Depends(require_workspace_access)):
#     return {"workspace": workspace.auth_token, "alerts": []}


# internal = APIRouter(prefix="/api/internal", dependencies=[Depends(require_internal)])


# internal = APIRouter(prefix="/api/internal", dependencies=[Depends(require_internal)])


# @internal.post("/auth-token", status_code=201)
# def add_auth_token(payload: dict, session: Session = Depends(get_session)):
#     token = payload.get("authToken")
#     if not isinstance(token, str) or not token:
#         raise HTTPException(status_code=422, detail="authToken is required")
#     if session.exec(select(AuthToken).where(AuthToken.token_hash == token)).first():
#         raise HTTPException(status_code=409, detail="Token already exists")
#     obj = AuthToken(token_hash=token)
#     session.add(obj)
#     session.commit()
#     return {"status": "created"}


# @internal.delete("/auth-token")
# def delete_auth_token(payload: dict, session: Session = Depends(get_session)):
#     token = payload.get("authToken")
#     if not isinstance(token, str) or not token:
#         raise HTTPException(status_code=422, detail="authToken is required")
#     obj = session.exec(select(AuthToken).where(AuthToken.token_hash == token)).first()
#     if obj is None:
#         raise HTTPException(status_code=404, detail="Token not found")
#     session.delete(obj)
#     session.commit()
#     return {"status": "deleted"}


# app.include_router(v1)
# app.include_router(internal)

import hmac
import os
from contextlib import asynccontextmanager
from typing import Optional

import httpx
from pydantic import BaseModel
from fastapi import APIRouter, Cookie, Depends, FastAPI, Header, HTTPException, Query
from sqlmodel import Session, select, func
from sqlalchemy import or_
from sqlalchemy.orm import defer

from common.db import get_session
from common.models import Alert, AuthToken, Log

NESTJS_URL = os.environ["NESTJS_BACKEND_URL"]
INTERNAL_SECRET = os.environ["INTERNAL_API_SECRET"]


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.http = httpx.AsyncClient(base_url=NESTJS_URL, timeout=5.0)
    yield
    await app.state.http.aclose()


app = FastAPI(title="DefendSOC BACKEND FASTAPI", lifespan=lifespan)


class WorkspaceCtx(BaseModel):
    auth_token: str
    role: str


def require_internal(authorization: str = Header(default="")):
    expected = f"Bearer {INTERNAL_SECRET}"
    if not hmac.compare_digest(authorization, expected):
        raise HTTPException(status_code=401, detail="Unauthorized")


async def require_workspace_access(
    workspace_slug: str,
    access_token: str | None = Cookie(default=None),
) -> WorkspaceCtx:
    if not access_token:
        raise HTTPException(status_code=401, detail="Missing access token")
    try:
        resp = await app.state.http.post(
            "/api/internal/validate",
            headers={"Authorization": f"Bearer {INTERNAL_SECRET}"},
            json={"access_token": access_token, "workspace_slug": workspace_slug},
        )
    except httpx.HTTPError:
        raise HTTPException(status_code=502, detail="Authorization service unavailable")

    if resp.status_code == 401:
        raise HTTPException(status_code=401, detail="Invalid access token")
    if resp.status_code == 403:
        raise HTTPException(status_code=403, detail="Not a workspace member")
    if resp.status_code != 200:
        raise HTTPException(status_code=502, detail="Authorization service error")
    data = resp.json()
    return WorkspaceCtx(auth_token=data["auth_token"], role=data["role"])


def token_id_for(session: Session, auth_token: str) -> int:
    """Resolve the workspace auth-token -> internal token_id, or 404 if unknown."""
    tid = session.exec(
        select(AuthToken.id).where(AuthToken.token_hash == auth_token)
    ).first()
    if tid is None:
        raise HTTPException(status_code=404, detail="Workspace not provisioned")
    return tid


@app.get("/api/v1/workspace/health")
def health_check():
    return {"status": "ok", "service": "logs | alerts", "version": "0.1.0"}


def _like_escape(q: str) -> str:
    return q.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def paginate(session: Session, stmt, model, before_id: Optional[int], limit: int,
             q: Optional[str] = None, search_cols=()):
    if q and search_cols:
        pattern = f"%{_like_escape(q)}%"
        stmt = stmt.where(or_(*[c.ilike(pattern, escape="\\") for c in search_cols]))
    if before_id is not None:
        stmt = stmt.where(model.id < before_id)
    rows = session.exec(stmt.order_by(model.id.desc()).limit(limit + 1)).all()
    has_more = len(rows) > limit
    items = rows[:limit]
    return {"items": items, "next_before_id": items[-1].id if has_more else None}


v1 = APIRouter(prefix="/api/v1/workspace/{workspace_slug}")


@v1.get("/logs")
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


@v1.get("/dashboard")
def get_dashboard_statistics(
    ctx: WorkspaceCtx = Depends(require_workspace_access),
    session: Session = Depends(get_session),
):
    tid = token_id_for(session, ctx.auth_token)
    total_investigating = session.exec(
        select(func.count()).where(Alert.status == "investigating", Alert.token_id == tid)
    ).one()
    total_resolved = session.exec(
        select(func.count()).where(Alert.status == "resolved", Alert.token_id == tid)
    ).one()
    total_alerts = session.exec(
        select(func.count()).where(Alert.token_id == tid)
    ).one()
    return {
        "total_investigating_alerts": total_investigating,
        "total_resolved_alerts": total_resolved,
        "total_alerts": total_alerts,
    }


@v1.get("/alerts")
def get_alerts(
    ctx: WorkspaceCtx = Depends(require_workspace_access),
    session: Session = Depends(get_session),
):
    tid = token_id_for(session, ctx.auth_token)
    rows = session.exec(
        select(Alert).where(Alert.token_id == tid).order_by(Alert.id.desc()).limit(50)
    ).all()
    return {"items": rows}


internal = APIRouter(prefix="/api/internal", dependencies=[Depends(require_internal)])


@internal.post("/auth-token", status_code=201)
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


@internal.delete("/auth-token")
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


app.include_router(v1)
app.include_router(internal)