FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@9 --activate
WORKDIR /repo

FROM base AS deps
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY packages/server/package.json packages/server/
COPY packages/frontend/package.json packages/frontend/panda.config.ts packages/frontend/postcss.config.cjs packages/frontend/
COPY packages/shared/package.json packages/shared/
COPY packages/design/package.json packages/design/
RUN pnpm install --frozen-lockfile --ignore-scripts

FROM deps AS dev
COPY packages/frontend packages/frontend
COPY packages/shared packages/shared
COPY packages/design packages/design
RUN pnpm --filter frontend prepare
ENV NODE_ENV=development
CMD ["pnpm", "--filter", "frontend", "dev"]

FROM deps AS build
COPY . .
RUN pnpm --filter frontend prepare && pnpm --filter frontend build
# Creates an isolated, prod-only bundle (deps + package.json) — no monorepo baggage
RUN pnpm --filter frontend deploy --prod /prod/app
RUN cp -r /repo/packages/frontend/dist /prod/app/dist
RUN pnpm i -g serve

FROM node:22-alpine AS app
WORKDIR /app
COPY --from=build /prod/app .
ENV PORT=1338
EXPOSE 1338
CMD ["serve", "-s", "dist"]