from contextlib import asynccontextmanager

import httpx
from fastapi import FastAPI

from .config import NESTJS_URL
from .routers import internal as internal_router
from .routers import workspace as workspace_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.http = httpx.AsyncClient(base_url=NESTJS_URL, timeout=5.0)
    yield
    await app.state.http.aclose()


app = FastAPI(title="DefendSOC BACKEND FASTAPI", lifespan=lifespan)


@app.get("/api/v1/workspace/health")
def health_check():
    return {"status": "ok", "service": "logs | alerts", "version": "0.1.0"}


app.include_router(workspace_router.router)
app.include_router(internal_router.router)