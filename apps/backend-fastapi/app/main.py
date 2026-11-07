from fastapi import FastAPI

app = FastAPI(title="DefendSOC SIEM API")

@app.get("/api/v1/siem/health")
def health_check():
    return {"status": "ok", "service": "backend-fastapi"}

# Placeholder for the Webhook receiver from NestJS
@app.post("/api/internal/auth-token")
def sync_auth_token(request: Request, payload: dict, session: Seesion = Depends(get_session)):
    headers = request.headers
    token = payload.get("authToken")
    select(AuthToken).where(AuthToken.token_hash == token)
    tokenObj = session.exec(statement).first()
    if tokenObj is None :
        auth_token = AuthToken(token_hash = token)
        session.add(auth_token)
        session.commit()
        session.refresh()
    else :
        return {"status":"Failed"}
    return {"status": "Success"}

@app.post("/api/internal/auth-token/delete")
def sync_auth_token(payload: dict, session: Seesion = Depends(get_session)):
    token = payload.get("authToken")
    select(AuthToken).where(AuthToken.token_hash == token)
    tokenObj = session.exec(statement).first()
    if tokenObj is None :
        return {"status":"Failed"}
    session.delete(tokenObj)
    session.commit()
    session.refresh()
    return {"status": "Success"}

@app.post("/api/v1/workspace/{workspace_slug}/logs", workspace_slug: str)
def sync_auth_token(request: Request, session: Seesion = Depends(get_session)):
    jwt = request.cookies.get("access_token")
    if not access_token:
            raise HTTPException(status_code=401, detail="Invalid or unauthorized Access token")
    if not workspace_slug:
            return RedirectResponse(url="/", status_code=303)
   async with httpx.AsyncClient() as client:
        response = await client.post(
            f"{NESTJS_BACKEND_URL}/api/internal/validate",
            headers={
                "Authorization": f"Bearer Internal"
            },
            json={
                "access_token": access_token
                "workspace_slug": workspace_slug
            },
            timeout=5.0
        )

    if response.status_code == 401:
        raise HTTPException(status_code=401, detail="Invalid access token")

    if response.status_code == 403:
        raise HTTPException(status_code=403, detail="Not a workspace member")

    if response.status_code != 200:
        raise HTTPException(status_code=502, detail="Authorization service unavailable")
    return {"status": "Success"}


@app.post("/api/v1/workspace/{workspace_slug}/alerts", workspace_slug: str)
def sync_auth_token(request: Request, session: Seesion = Depends(get_session)):
    jwt = request.cookies.get("access_token")
    if not access_token:
            raise HTTPException(status_code=401, detail="Invalid or unauthorized Access token")
    if not workspace_slug:
            return RedirectResponse(url="/", status_code=303)
   async with httpx.AsyncClient() as client:
        response = await client.post(
            f"{NESTJS_BACKEND_URL}/api/internal/validate",
            headers={
                "Authorization": f"Bearer Internal"
            },
            json={
                "access_token": access_token
                "workspace_slug": workspace_slug
            },
            timeout=5.0
        )

    if response.status_code == 401:
        raise HTTPException(status_code=401, detail="Invalid access token")

    if response.status_code == 403:
        raise HTTPException(status_code=403, detail="Not a workspace member")

    if response.status_code != 200:
        raise HTTPException(status_code=502, detail="Authorization service unavailable")
    return {"status": "Success"}