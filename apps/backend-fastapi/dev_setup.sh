#!/usr/bin/env bash
set -euo pipefail

# ─────────────────────────────────────────────────────────────
#  DefendSOC FastAPI backend - containerized dev setup
#  No root needed. Runs PostgreSQL + FastAPI in Docker,
#  seeds the database with fake data.
# ─────────────────────────────────────────────────────────────

DB_USER="defendsoc_fastapi"
DB_PASS="f6604258170d0fe02cbfe2"
DB_NAME="defendsoc_db_fastapi"
DB_PORT="5433"

FASTAPI_PORT="8000"
NESTJS_URL="http://host.docker.internal:3000"
INTERNAL_SECRET="defendsoc_internal_webhook_secret"
CORS_ORIGINS="http://localhost:3173,http://localhost:5173"

NETWORK="defendsoc-dev"
DB_CONTAINER="defendsoc-dev-db"
API_CONTAINER="defendsoc-dev-fastapi"

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
APPS_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

green()  { printf '\033[1;32m%s\033[0m\n' "$*"; }
yellow() { printf '\033[1;33m%s\033[0m\n' "$*"; }

# ─────────── 1. Docker network ───────────
green ">> Step 1: Docker network"
docker network inspect "$NETWORK" &>/dev/null \
    || docker network create "$NETWORK"

# ─────────── 2. PostgreSQL container ───────────
green ">> Step 2: PostgreSQL"

if docker ps -a --format '{{.Names}}' | grep -q "^${DB_CONTAINER}$"; then
    yellow "   Container $DB_CONTAINER already exists, starting it..."
    docker start "$DB_CONTAINER" 2>/dev/null || true
else
    docker run -d \
        --name "$DB_CONTAINER" \
        --network "$NETWORK" \
        -e POSTGRES_USER="$DB_USER" \
        -e POSTGRES_PASSWORD="$DB_PASS" \
        -e POSTGRES_DB="$DB_NAME" \
        -p "$DB_PORT:5432" \
        postgres:16-alpine
fi

green "   Waiting for PostgreSQL to be ready..."
until docker exec "$DB_CONTAINER" pg_isready -U "$DB_USER" -d "$DB_NAME" &>/dev/null; do
    sleep 1
done
green "   PostgreSQL ready on port $DB_PORT"

# ─────────── 3. Build FastAPI image ───────────
green ">> Step 3: Building FastAPI image"

docker build \
    -t defendsoc-fastapi-dev \
    -f "$SCRIPT_DIR/Dockerfile" \
    "$APPS_DIR"

# ─────────── 4. Seed the database ───────────
green ">> Step 4: Seeding database with fake data"

docker run --rm \
    --add-host=host.docker.internal:host-gateway \
    --network "$NETWORK" \
    -e DATABASE_URL="postgresql://$DB_USER:$DB_PASS@$DB_CONTAINER:5432/$DB_NAME" \
    -e NESTJS_BACKEND_URL="$NESTJS_URL" \
    -e INTERNAL_API_SECRET="$INTERNAL_SECRET" \
    -v "$SCRIPT_DIR/seed.py:/app/seed.py:ro" \
    defendsoc-fastapi-dev \
    python seed.py

# ─────────── 5. Start FastAPI container ───────────
green ">> Step 5: Starting FastAPI on port $FASTAPI_PORT"

# remove old container if exists
docker rm -f "$API_CONTAINER" 2>/dev/null || true

docker run -d \
    --add-host=host.docker.internal:host-gateway \
    --name "$API_CONTAINER" \
    --network "$NETWORK" \
    -e DATABASE_URL="postgresql://$DB_USER:$DB_PASS@$DB_CONTAINER:5432/$DB_NAME" \
    -e NESTJS_BACKEND_URL="$NESTJS_URL" \
    -e DEV_TOKEN_HASH="dev-token-hash-for-testing" \
    -e DEV_MODE=TRUE \
    -e INTERNAL_API_SECRET="$INTERNAL_SECRET" \
    -e CORS_ORIGINS="$CORS_ORIGINS" \
    -p "$FASTAPI_PORT:8000" \
    defendsoc-fastapi-dev

echo ""
green "Done!"
echo "  Database:  localhost:$DB_PORT  ($DB_NAME)"
echo "  FastAPI:   http://localhost:$FASTAPI_PORT"
echo "  Health:    http://localhost:$FASTAPI_PORT/api/v1/workspace/health"
echo ""
yellow "Commands:"
echo "  Logs:      docker logs -f $API_CONTAINER"
echo "  Stop:      docker stop $API_CONTAINER $DB_CONTAINER"
echo "  Re-seed:   docker run --rm --network $NETWORK \\"
echo "               -e DATABASE_URL=\"postgresql://$DB_USER:$DB_PASS@$DB_CONTAINER:5432/$DB_NAME\" \\"
echo "               -e NESTJS_BACKEND_URL=\"$NESTJS_URL\" \\"
echo "               -e INTERNAL_API_SECRET=\"$INTERNAL_SECRET\" \\"
echo "               -v \"$SCRIPT_DIR/seed.py:/app/seed.py:ro\" \\"
echo "               defendsoc-fastapi-dev python seed.py"
echo "  Cleanup:   docker rm -f $API_CONTAINER $DB_CONTAINER && docker network rm $NETWORK"