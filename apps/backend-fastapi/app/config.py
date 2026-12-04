import os

NESTJS_URL = os.environ["NESTJS_BACKEND_URL"]
INTERNAL_SECRET = os.environ["INTERNAL_API_SECRET"]

AUTH_CACHE_TTL = int(os.environ.get("AUTH_CACHE_TTL", "300"))
AUTH_CACHE_MAX_SIZE = int(os.environ.get("AUTH_CACHE_MAX_SIZE", "1000"))

CORS_ORIGINS = [
    origin.strip()
    for origin in os.environ.get("CORS_ORIGINS", "http://localhost:3173").split(",")
    if origin.strip()
] 