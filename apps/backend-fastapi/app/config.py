import os

NESTJS_URL = os.environ["NESTJS_BACKEND_URL"]
INTERNAL_SECRET = os.environ["INTERNAL_API_SECRET"]

AUTH_CACHE_TTL = int(os.environ.get("AUTH_CACHE_TTL", "60"))
AUTH_CACHE_MAX_SIZE = int(os.environ.get("AUTH_CACHE_MAX_SIZE", "1000"))

CORS_ORIGINS = [
    origin.strip()
    for origin in os.environ.get("CORS_ORIGINS", "https://localhost:4433").split(",")
    if origin.strip()
]

SEVERITY_RANGES = {
    "critical": (12, 15),
    "high": (8, 11),
    "medium": (4, 7),
    "low": (0, 3),
}

VALID_STATUS = {"new", "acknowledged", "investigating", "resolved", "false_positive"}

VIEW_ROLES = ("SOC_ADMIN", "ANALYST")
WRITE_ROLES = ("SOC_ADMIN",)

MAX_TIMELINE_DAYS = 366