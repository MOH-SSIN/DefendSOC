import hmac
import os
from contextlib import asynccontextmanager

import httpx
from fastapi import APIRouter, Cookie, Depends, FastAPI, Header, HTTPException
from sqlmodel import Session, select

from database.db import get_session        
from database.models import AuthToken

NESTJS_URL = os.environ["NESTJS_BACKEND_URL"]
INTERNAL_SECRET = os.environ["INTERNAL_API_SECRET"]


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.http = httpx.AsyncClient(base_url=NESTJS_URL, timeout=5.0)
    yield
    await app.state.http.aclose()


app = FastAPI(title="DefendSOC SIEM API", lifespan=lifespan)

def require_internal(authorization: str = Header(default="")):
    expected = f"Bearer {INTERNAL_SECRET}"
    if not hmac.compare_digest(authorization, expected):
        raise HTTPException(status_code=401, detail="Unauthorized")


async def require_workspace_access(workspace_slug: str, access_token: str | None = Cookie(default=None),) -> str:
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
    return data["authToken"]


@app.get("/api/v1/health")
def health_check():
    return {"status": "ok", "service": "logs | alerts", "version": "0.1.0"}


v1 = APIRouter(prefix="/api/v1/workspace/{workspace_slug}")


@v1.get("/logs")
async def get_logs(workspaceAuthToken: str = Depends(require_workspace_access)):
    return {"workspace": workspaceAuthToken, "logs": []}


@v1.get("/alerts")
async def get_alerts(workspaceAuthToken: str = Depends(require_workspace_access)):
    return {"workspace": workspaceAuthToken, "alerts": []}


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