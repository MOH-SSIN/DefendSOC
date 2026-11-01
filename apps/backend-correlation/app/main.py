from fastapi import FastAPI

app = FastAPI(title="DefendSOC Correlation Engine")

@app.get("/api/v1/correlation/health")
def health_check():
    return {"status": "ok", "service": "correlation-engine"}

# Placeholder for Client Script Ingestion
@app.post("/api/v1/correlation/ingest")
def ingest_logs(payload: dict):
    return {"status": "ingested", "events": len(payload.get("logs", []))}