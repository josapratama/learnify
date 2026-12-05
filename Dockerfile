# Production Multi-stage Dockerfile for Learnify (Next.js 16 + Prisma + PostgreSQL)
FROM node:22-alpine AS builder

WORKDIR /app

RUN apk add --no-cache openssl libc6-compat python3

# Install dependencies cleanly using lockfile with BuildKit npm cache
COPY package.json package-lock.json* ./
RUN --mount=type=cache,target=/root/.npm npm ci --loglevel=info --no-audit --no-fund || npm install --loglevel=info --no-audit --no-fund

# Copy source files
COPY . .

# Generate Prisma Client & Build Next.js
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production
RUN npx prisma generate
RUN npm run build

# Production Runner Stage
FROM node:22-alpine AS runner

WORKDIR /app

RUN apk add --no-cache openssl libc6-compat python3 g++ go rust

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
ENV NEXT_TELEMETRY_DISABLED=1
ENV GOCACHE=/tmp/go-cache
ENV GOPATH=/tmp/go

# Copy standalone output and static assets
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public

# Copy Prisma schema and migrations for db migrate/seed
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/node_modules/prisma ./node_modules/prisma
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma

EXPOSE 3000

CMD ["sh", "-c", "npx prisma migrate deploy || true && node server.js"]

