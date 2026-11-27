import os

NESTJS_URL = os.environ["NESTJS_BACKEND_URL"]
INTERNAL_SECRET = os.environ["INTERNAL_API_SECRET"]
DEV_MODE = os.environ.get("DEV_MODE", "").lower() in ("1", "true", "yes")
DEV_TOKEN_HASH = os.environ.get("DEV_TOKEN_HASH", "dev-token-hash-for-testing")

AUTH_CACHE_TTL = int(os.environ.get("AUTH_CACHE_TTL", "300"))
AUTH_CACHE_MAX_SIZE = int(os.environ.get("AUTH_CACHE_MAX_SIZE", "1000"))

CORS_ORIGINS = [
    origin.strip()
    for origin in os.environ.get("CORS_ORIGINS", "http://localhost:3173").split(",")
    if origin.strip()
] 