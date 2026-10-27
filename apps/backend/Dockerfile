# --- Stage 1: Builder ---
FROM node:22-alpine AS builder

RUN npm install -g pnpm && apk add --no-cache openssl python3 make g++

WORKDIR /app

COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY apps/backend ./apps/backend
COPY packages/database ./packages/database

RUN pnpm install --frozen-lockfile
RUN pnpm --filter database run generate
RUN pnpm --filter backend run build

# --- Stage 2: Runner ---
FROM node:22-alpine

RUN npm install -g pnpm && apk add --no-cache openssl

WORKDIR /app

COPY --from=builder /app ./

EXPOSE 3166

# Push schema to Postgres automatically on boot, then launch NestJS in prod mode
CMD ["sh", "-c", "pnpm --filter database run push && pnpm --filter backend run start:prod"]