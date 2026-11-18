import os

NESTJS_URL = os.environ["NESTJS_BACKEND_URL"]
INTERNAL_SECRET = os.environ["INTERNAL_API_SECRET"]


# router = APIRouter(prefix="/api/v1/workspace/{workspace_slug}") np need for this 