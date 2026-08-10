FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@9 --activate
WORKDIR /repo

FROM base AS deps
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY packages/server/package.json packages/server/
COPY packages/app/package.json packages/app/panda.config.ts packages/app/postcss.config.cjs packages/app/
COPY packages/shared/package.json packages/shared/
COPY packages/design/package.json packages/design/
RUN pnpm install --frozen-lockfile --ignore-scripts

FROM deps AS dev
COPY packages/app packages/app
COPY packages/shared packages/shared
COPY packages/design packages/design
RUN pnpm --filter app prepare
ENV NODE_ENV=development
CMD ["pnpm", "--filter", "app", "dev"]

FROM deps AS build
COPY . .
RUN pnpm --filter app prepare && pnpm --filter app build
# Creates an isolated, prod-only bundle (deps + package.json) — no monorepo baggage
RUN pnpm --filter app deploy --prod /prod/app
RUN cp -r /repo/packages/app/dist /prod/app/dist

FROM node:22-alpine AS app
WORKDIR /app
COPY --from=build /prod/app .
ENV PORT=1338
EXPOSE 1338
CMD ["node", "dist/server/entry.mjs"]