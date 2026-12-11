# --- Stage 1: Builder ---
FROM node:22-alpine AS builder

RUN npm install -g pnpm@12.23.0 && apk add --no-cache openssl

WORKDIR /app

COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY apps/frontend/package.json ./apps/frontend/
COPY packages/database-nest/package.json ./packages/database-nest/

RUN pnpm install --frozen-lockfile

COPY apps/frontend ./apps/frontend
COPY packages/database-nest ./packages/database-nest

# Generate Prisma types first in case frontend imports shared types from 'database-nest'
RUN DATABASE_URL=postgresql://build:build@localhost:5432/build pnpm --filter database-nest run generate
ARG VITE_GOOGLE_AUTH_URL
ENV VITE_GOOGLE_AUTH_URL=$VITE_GOOGLE_AUTH_URL
RUN pnpm --filter frontend run build

# --- Stage 2: Runner ---
FROM nginx:alpine

COPY --from=builder /app/apps/frontend/dist /usr/share/nginx/html

# Inline SPA routing config so React Router never throws 404 on refresh
RUN printf 'server {\n\
    listen 80;\n\
    location / {\n\
        root /usr/share/nginx/html;\n\
        index index.html index.htm;\n\
        try_files $uri $uri/ /index.html;\n\
    }\n\
}\n' > /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
