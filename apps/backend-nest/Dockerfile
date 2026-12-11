# --- Stage 1: Builder ---
FROM node:22-alpine AS builder

# Install pnpm and OpenSSL (Prisma dependency)
RUN npm install -g pnpm@12.23.0 && apk add --no-cache openssl

WORKDIR /app

COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY apps/backend-nest/package.json ./apps/backend-nest/
COPY packages/database-nest/package.json ./packages/database-nest/

RUN pnpm install --frozen-lockfile

COPY packages/database-nest ./packages/database-nest
COPY apps/backend-nest ./apps/backend-nest

# Prisma needs a URL for config validation during generation. Migrations use the runtime URL.
RUN cd packages/database-nest && \
    DATABASE_URL=postgresql://build:build@localhost:5432/build pnpm run generate
RUN cd apps/backend-nest && pnpm run build

# --- Stage 2: Runner ---
FROM node:22-alpine

RUN npm install -g pnpm@12.23.0 && apk add --no-cache openssl

WORKDIR /app

# Copy the built workspace from the builder stage
COPY --from=builder /app ./

WORKDIR /app/apps/backend-nest

EXPOSE 3166

# Start the compiled NestJS application
CMD ["sh", "-c", "cd /app/packages/database-nest && pnpm prisma migrate deploy && cd /app/apps/backend-nest && exec pnpm run start:prod"]
