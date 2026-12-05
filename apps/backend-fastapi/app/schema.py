from pydantic import BaseModel


class WorkspaceCtx(BaseModel):
    auth_token: str
    role: str
    userId: str