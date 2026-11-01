from fastapi import FastAPI

app = FastAPI(title="DefendSOC SIEM API")

@app.get("/api/v1/siem/health")
def health_check():
    return {"status": "ok", "service": "backend-fastapi"}

# Placeholder for the Webhook receiver from NestJS
@app.post("/api/internal/auth-token")
def sync_auth_token(payload: dict):
    return {"status": "synced", "workspace_id": payload.get("workspace_id")}