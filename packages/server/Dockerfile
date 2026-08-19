# syntax=docker/dockerfile:1
FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@9 --activate
WORKDIR /repo

FROM base AS deps
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY packages/server/package.json packages/server/
COPY packages/frontend/package.json packages/frontend/
COPY packages/shared/package.json packages/shared/
COPY packages/design/package.json packages/design/
RUN pnpm install --frozen-lockfile --ignore-scripts

FROM deps AS dev
COPY packages/server packages/server
COPY packages/shared packages/shared
ENV NODE_ENV=development
CMD ["pnpm", "--filter", "server", "start:dev"]

FROM deps AS build
COPY . .
RUN pnpm --filter server build
# Creates an isolated, prod-only bundle (deps + dist) — no monorepo baggage
RUN pnpm --filter server deploy --prod /prod/server

FROM node:22-alpine AS server
WORKDIR /app
COPY --from=build /prod/server .
EXPOSE 3000
CMD ["node", "dist/main.js"]