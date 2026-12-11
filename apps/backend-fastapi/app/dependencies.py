import hmac
import time

import httpx
from fastapi import Cookie, Header, HTTPException, Request
from sqlmodel import Session, select

from common.models import AuthToken

from .config import (
    INTERNAL_SECRET,
    AUTH_CACHE_TTL, AUTH_CACHE_MAX_SIZE,
)
from .schema import WorkspaceCtx

_auth_cache: dict[str, tuple[WorkspaceCtx, float]] = {}


def _cache_get(key: str) -> WorkspaceCtx | None:
    entry = _auth_cache.get(key)
    if entry is None:
        return None
    ctx, expires_at = entry
    if time.monotonic() > expires_at:
        del _auth_cache[key]
        return None
    return ctx


def evict_user(user_id: str) -> int:
    keys = [k for k, (ctx, _) in _auth_cache.items() if ctx.user_id == user_id]
    for k in keys:
        del _auth_cache[k]
    return len(keys)

def evict_users_of_an_removed_workspace(auth_token: str) -> None:
    keys = [k for k, (ctx, _) in _auth_cache.items() if ctx.auth_token == auth_token]
    for k in keys:
        del _auth_cache[k]

def _cache_set(key: str, ctx: WorkspaceCtx) -> None:
    if len(_auth_cache) >= AUTH_CACHE_MAX_SIZE:
        now = time.monotonic()
        expired = [k for k, (_, exp) in _auth_cache.items() if now > exp]
        for k in expired:
            del _auth_cache[k]
        if len(_auth_cache) >= AUTH_CACHE_MAX_SIZE:
            oldest_key = min(_auth_cache, key=lambda k: _auth_cache[k][1])
            del _auth_cache[oldest_key]
    _auth_cache[key] = (ctx, time.monotonic() + AUTH_CACHE_TTL)


def require_internal(authorization: str = Header(default="")):
    expected = f"Bearer {INTERNAL_SECRET}"
    if not hmac.compare_digest(authorization, expected):
        raise HTTPException(status_code=401, detail="Unauthorized")


async def require_workspace_access(
    request: Request,
    workspace_slug: str,
    access_token: str | None = Cookie(default=None),
) -> WorkspaceCtx:

    if not access_token:
        raise HTTPException(status_code=401, detail="Missing access token")

    cache_key = f"{access_token}:{workspace_slug}"
    cached = _cache_get(cache_key)
    if cached is not None:
        return cached

    try:
        resp = await request.app.state.http.post(
            "/api/v1/internal/validate",
            headers={"Authorization": f"Bearer {INTERNAL_SECRET}"},
            json={"access_token": access_token, "workspace_slug": workspace_slug},
        )
    except httpx.HTTPError:
        raise HTTPException(status_code=502, detail="Authorization service unavailable")

    if resp.status_code == 401:
        raise HTTPException(status_code=401, detail="Invalid access token")
    if resp.status_code == 403:
        raise HTTPException(
            status_code=403,
            detail={"message": "Not a workspace member", "code": "WORKSPACE_ACCESS_REVOKED"},
        )
    if resp.status_code != 200:
        raise HTTPException(status_code=502, detail="Authorization service error")

    data = resp.json()
    ctx = WorkspaceCtx(auth_token=data["authToken"], role=data["role"], user_id=data.get("userId"))
    _cache_set(cache_key, ctx)
    return ctx


def token_id_for(session: Session, auth_token: str) -> int:
    tid = session.exec(
        select(AuthToken.id).where(AuthToken.token == auth_token)
    ).first()
    if tid is None:
        raise HTTPException(status_code=404, detail="Workspace not provisioned")
    return tid

def _like_escape(q: str) -> str:
    return q.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
