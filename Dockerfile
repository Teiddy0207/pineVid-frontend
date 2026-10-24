# syntax=docker/dockerfile:1
# PipeVid frontend (Next.js standalone). Build with ./build.prod.sh — the
# NEXT_PUBLIC_* addresses are compiled into the bundle, so they are build args.

FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,id=pipevid-frontend-npm,target=/root/.npm \
    npm ci --prefer-offline --no-audit --no-fund

FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_MINIO_URL
ARG NEXT_PUBLIC_SRS_URL
ARG NEXT_PUBLIC_RTMP_SERVER_URL
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL \
    NEXT_PUBLIC_MINIO_URL=$NEXT_PUBLIC_MINIO_URL \
    NEXT_PUBLIC_SRS_URL=$NEXT_PUBLIC_SRS_URL \
    NEXT_PUBLIC_RTMP_SERVER_URL=$NEXT_PUBLIC_RTMP_SERVER_URL \
    NEXT_TELEMETRY_DISABLED=1
RUN --mount=type=cache,id=pipevid-frontend-next,target=/app/.next/cache \
    npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY --from=builder --chown=node:node /app/public ./public
USER node
EXPOSE 3000
CMD ["node", "server.js"]
