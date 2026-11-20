import os

NESTJS_URL = os.environ["NESTJS_BACKEND_URL"]
INTERNAL_SECRET = os.environ["INTERNAL_API_SECRET"]

CORS_ORIGINS = [
    origin.strip()
    for origin in os.environ.get("CORS_ORIGINS", "http://localhost:3173").split(",")
    if origin.strip()
] 