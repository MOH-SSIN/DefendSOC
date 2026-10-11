# --- Builder Stage ---
FROM node:20-alpine AS builder

# Install pnpm and OpenSSL (OpenSSL is strictly required by the Prisma engine)
RUN npm install -g pnpm && apk add --no-cache openssl

WORKDIR /app
    
# Copy the monorepo workspace configuration
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./

# Copy the backend and shared database packages
COPY apps/backend ./apps/backend
COPY packages/database ./packages/database

# Install all workspace dependencies exactly as locked
RUN pnpm install --frozen-lockfile

# Generate the Prisma Client and compile the NestJS backend
RUN pnpm --filter database run generate
RUN pnpm --filter backend run build

# Isolate the backend and its production dependencies into a clean folder
RUN pnpm --filter backend --prod deploy /pruned

# --- Runner Stage ---
FROM node:20-alpine

# Only OpenSSL is needed here for Prisma. pnpm is no longer required in production!
RUN apk add --no-cache openssl

WORKDIR /app

# Copy ONLY the pruned, compiled production workspace from the builder stage
COPY --from=builder /pruned ./

# Expose the API port matching the internal docker-compose mapping
EXPOSE 3000

# Start the compiled NestJS application directly via Node (Engine layer)
CMD ["node", "dist/main.js"]