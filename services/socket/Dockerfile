# Build from monorepo root (Koyeb runs amd64):
#   docker build --platform linux/amd64 -f services/socket/Dockerfile -t virtality-socket:preview .
#
# Koyeb runs this image and mounts the service's settings as a file at
# /app/services/socket/.env. The container also starts without that file.

FROM node:24-bookworm-slim AS base

ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0

RUN corepack enable && corepack prepare pnpm@11.9.0 --activate

WORKDIR /app

# Cut the monorepo down to the socket and the workspace packages it imports,
# so a change that only touches the Next apps leaves the later layers cached.
FROM base AS pruner

COPY . .
RUN pnpm dlx turbo@2.8.11 prune @virtality/socket --docker

FROM base AS builder

RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

# Manifests and lockfile first: the install layer only rebuilds when they change.
COPY --from=pruner /app/out/json/ ./
COPY .pnpmfile.cjs ./
RUN pnpm install --frozen-lockfile

COPY --from=pruner /app/out/full/ ./

# prisma generate reads this via prisma.config.ts; generate does not connect.
ENV DATABASE_URL=postgresql://build:build@127.0.0.1:5432/build

RUN pnpm turbo run build --filter=@virtality/socket
# Self-contained copy of the socket with production deps only, so the runtime
# image does not carry the workspace or dev tooling.
RUN pnpm deploy --legacy --filter @virtality/socket --prod /out

FROM node:24-bookworm-slim AS runner

RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

ENV NODE_ENV=production
ENV PORT=8000

WORKDIR /app

COPY --from=builder --chown=node:node /out ./

USER node

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --start-interval=2s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:8000/warmup').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]

# The deployed commit, reported as `service.version` on every log line. Last,
# because it changes on every build.
ARG GIT_SHA
ENV SERVICE_VERSION=$GIT_SHA

CMD ["node", "--env-file-if-exists=/app/services/socket/.env", "dist/src/app.js"]
