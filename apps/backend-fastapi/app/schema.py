from pydantic import BaseModel


class WorkspaceCtx(BaseModel):
    auth_token: str
    role: str
    user_id: str | None = None

class StatusUpdate(BaseModel):
    status: str