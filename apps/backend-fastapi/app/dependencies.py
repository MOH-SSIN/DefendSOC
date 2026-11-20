import hmac

import httpx
from fastapi import Cookie, Header, HTTPException, Request
from sqlmodel import Session, select

from common.models import AuthToken

from .config import INTERNAL_SECRET
# fix the file name form schemas to schema in line 9

from .schema import WorkspaceCtx


def require_internal(authorization: str = Header(default="")):
    expected = f"Bearer {INTERNAL_SECRET}"
    if not hmac.compare_digest(authorization, expected):
        raise HTTPException(status_code=401, detail="Unauthorized")

# for the project testing
import os
# ... at module level:
DEV_MODE = os.getenv("DEV_MODE") == "1"
DEV_TOKEN = os.getenv("DEV_AUTH_TOKEN", "demo-token-hash-001")

async def require_workspace_access(
    request: Request,
    workspace_slug: str,
    access_token: str | None = Cookie(default=None),
) -> WorkspaceCtx:
    if DEV_MODE:                                     # ← test shortcut
        return WorkspaceCtx(auth_token=DEV_TOKEN, role="soc_admin")
    if not access_token:
        raise HTTPException(status_code=401, detail="Missing access token")
    try:
        resp = await request.app.state.http.post(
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