# --- Builder Stage (The Factory) ---
FROM node:20-alpine AS builder

RUN npm install -g pnpm

WORKDIR /app

# Copy workspace config and package files
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY apps/frontend ./apps/frontend
COPY packages/database ./packages/database

# Install dependencies and build the React app
RUN pnpm install --frozen-lockfile
RUN pnpm --filter frontend run build

# --- Runner Stage (The Web Server) ---
FROM nginx:alpine

# Copy the compiled React UI from the builder stage
COPY --from=builder /app/apps/frontend/dist /usr/share/nginx/html

# Copy a custom Nginx config if needed (optional, but good for React Router)
# COPY apps/frontend/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 443

CMD ["nginx", "-g", "daemon off;"]