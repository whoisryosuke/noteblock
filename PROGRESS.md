# PROGRESS.md

> State tracker for `PLAN.md`. **Source of truth for what is done.**
> Agents: read this at the start of every session; update it before you stop.
> Humans: edit freely — the agent will respect `Blocked`/`Notes for next session`.

**Last updated:** _2026-10-08 by agent (P7.1 done)_
**Current phase:** Phase 7 — Hardening & release prep
**Current task:** P7.2 (next)

---

## Status legend

| Mark  | Meaning                                      |
| ----- | -------------------------------------------- |
| `[ ]` | Not started                                  |
| `[~]` | In progress (at most **one** task at a time) |
| `[x]` | Done — all _Done when_ items verified        |
| `[!]` | Blocked — see **Blockers**                   |
| `[-]` | Skipped / superseded — see **Decisions**     |

---

## Verify Commands

_Run from the repo root. Verified green on 2026-10-08 unless noted._

```bash
pnpm install          # deps + postinstall hooks (panda codegen, prisma generate)
pnpm db:generate      # regen Prisma client → packages/shared/src/generated/prisma (also runs on postinstall)
pnpm typecheck        # pnpm -r --if-present typecheck → server `tsc --noEmit`, frontend `tsc -b`
pnpm lint             # pnpm -r --if-present lint → server eslint, frontend oxlint (warnings only, 0 errors)
pnpm test             # pnpm -r --if-present test → server jest 8/8, frontend vitest 1/1, shared vitest 1/1 (design: no runner, no tests)
pnpm build            # pnpm -r --if-present build → server `nest build`, frontend `tsc -b && vite build`
docker compose config # validate compose files incl. override (passes)
docker compose up -d  # boot postgres (host 7100→container 5432) + server (:3000) + app (:1338) — verified 2026-10-08
```

Verified live 2026-10-08: `postgres` healthy; `GET localhost:3000/` → greeting; `GET localhost:3000/pages` → 4 pre-existing rows (Aug volume, schema already migrated); `GET localhost:1338/` → 200. Stack left running.

Known pre-existing failures (do not fix unless a task requires it):

Known pre-existing failures (do not fix unless a task requires it):

- Host port 5432 is occupied by an unrelated project (`social-media-queue-db-1`); noteblock postgres is therefore mapped to **host 7100 → container 5432** (see Decisions). Host-side `DATABASE_URL` uses `localhost:7100` (`packages/server/.env`, gitignored; `.env.example` updated to match). In-container `DATABASE_URL` still uses `postgres:5432` (unchanged).
- Lint warnings (exit 0, left as-is): oxlint `only-export-components` in the 3 TanStack Router route files (required pattern), `refs` access in `Editor.tsx` (guarded by `loaded` state), `exhaustive-deps` in `SyncPlugin.tsx` (see Backlog), `{icon && icon}` in `Dropdown.tsx`, `set-state-in-effect` in `Sidebar.tsx` (close-on-navigate; same-value sets are no-ops, no event to hang on instead); eslint `no-unsafe-argument(any)` in the 3 `findAll` controllers + `no-floating-promises` in `server/src/main.ts`.

---

## Task checklist

### Phase 0 — Audit & baseline

- [x] **P0.1** Repo audit
- [x] **P0.2** Green baseline
- [x] **P0.3** Test scaffolding

### Phase 1 — Data model & page hierarchy

- [x] **P1.1** Schema: hierarchy, icon, archive
- [x] **P1.2** Shared types & block registry
- [x] **P1.3** Pages API
- [x] **P1.4** Block persistence handles `child_page` and archiving

### Phase 2 — Block nodes

- [x] **P2.1** Node base & ID preservation utility
- [x] **P2.2** `HeadingNode` (H1, H2)
- [x] **P2.3** `QuoteNode`
- [x] **P2.4** `CalloutNode`
- [x] **P2.5** `CodeNode`
- [x] **P2.6** `ChildPageNode`
- [x] **P2.7** Registration, hydration & sync for all types

### Phase 3 — Sidebar & page hierarchy UI

- [x] **P3.1** Page tree data layer
- [x] **P3.2** `PageIcon` & `EmojiPicker`
- [x] **P3.3** Sidebar tree
- [x] **P3.4** Page header
- [x] **P3.5** Page actions & archive UX

### Phase 4 — Block menu

- [x] **P4.1** Block handle & menu trigger
- [x] **P4.2** Menu content
- [x] **P4.3** Slash command _(stretch)_

### Phase 5 — Search

- [x] **P5.1** Search index migration
- [x] **P5.2** Search endpoint
- [x] **P5.3** Search modal

### Phase 6 — PWA & mobile

- [x] **P6.1** PWA shell
- [x] **P6.2** Responsive layout
- [x] **P6.3** Touch ergonomics

### Phase 7 — Hardening & release prep

- [x] **P7.1** Test pass
- [ ] **P7.2** Performance
- [ ] **P7.3** Accessibility & polish
- [ ] **P7.4** Docs

---

## Repo Notes

_Concrete paths and facts only — no speculation. Audited 2026-10-08._

| Topic                                               | Finding |
| --------------------------------------------------- | ------- |
| Package names / paths                               | Root `your-app-monorepo` (private). Workspaces `packages/*` only (`pnpm-workspace.yaml` lists `apps/*` too but no `apps/` dir exists): `server` (`packages/server`), `frontend` (`packages/frontend`), `shared` (`packages/shared`), `design` (`packages/design`). |
| Root scripts                                        | Root now has `dev` (parallel `frontend dev` + `server start:dev`), `build`/`typecheck`/`lint`/`test` (each `pnpm -r --if-present …`), `db:generate` (→ `server db:generate`), plus existing `start:*`. `server` gained `typecheck` (`tsc --noEmit`) and non-mutating `lint` (`lint:fix` = old `--fix` behavior); `frontend` gained `typecheck` (`tsc -b`). |
| DB provider                                         | **Postgres.** `datasource db { provider = "postgresql" }` (`packages/server/prisma/schema.prisma:7-9`); `docker-compose.yml` runs `postgres:16` (`notesdb`, user/pass `app`). `PrismaService` uses `@prisma/adapter-pg` with `DATABASE_URL` (`packages/server/src/prisma/prisma.service.ts`). So PLAN §3.6 Postgres FTS plan stands. |
| Prisma schema location                              | `packages/server/prisma/schema.prisma`; config `packages/server/prisma.config.ts` (+ `SHADOW_DATABASE_URL` → scratch `notesdb_shadow` DB for migrate tooling); migrations in `packages/server/prisma/migrations/` (`20260817210731_init`, `20260817213504_optional_folder`, `20261008010701_page_hierarchy`). Generated client output to `packages/shared/src/generated/prisma` (**gitignored**, regen via `pnpm db:generate` / postinstall). |
| Key models (Page, Block, …)                         | `Folder { id, title, pages, createdAt }`; `Page { id, title, blocks, createdAt, updatedAt, folderId? → Folder? onDelete Cascade }` — **no** `parentId/iconType/iconValue/archivedAt/position`. `Block { id, pageId→Page Cascade, parentId? self-relation onDelete SetNull, type: BlockType, content: Json, order: String, searchableText: String?, createdAt, updatedAt }` — **no** `childPageId/text`. `BlockType` enum: `PARAGRAPH, LIST, TODO, IMAGE, VIDEO, BOOKMARK, CALLOUT, QUOTE`. `Page.folderId` was NOT NULL in init migration, made optional by `20260817213504_optional_folder`. |
| Lexical version                                     | `lexical@^0.49.0`, `@lexical/react@^0.49.0`, `@lexical/rich-text@^0.49.0` (`packages/frontend/package.json:17,21-22`). No `@lexical/code`, `@lexical/markdown`, `@lexical/list` installed. |
| Lexical plugins in use                              | `RichTextPlugin`, `HistoryPlugin`, `AutoFocusPlugin`, `DraggableBlockPlugin_EXPERIMENTAL` (anchor=container div, `::` menu stub, target-line div) — all in `packages/frontend/src/components/editor/Editor.tsx:4-13,88-118`. Custom `SyncPlugin` + `HydratePlugin` (`plugins/`). No markdown/shortcut, code-highlight, list, or slash-command plugins. |
| `ParagraphNode` location & how block ID is assigned | `packages/frontend/src/components/editor/nodes/ParagraphNode.ts`: `CustomParagraphNode extends ParagraphNode`, `getType()="custom-paragraph"`, `constructor(blockId?=crypto.randomUUID())`, `__blockId` field with get/set, `exportJSON/exportBlock` stamp `type/version:1/blockId`, `paragraphNodeConfig` uses `replace: ParagraphNode → CustomParagraphNode`. Registered as `[CustomParagraphNode, paragraphNodeConfig]` in `Editor.tsx:82`. **Bugs confirmed:** `exportBlock().getChildNodeJSON` recurses on itself for non-inline nodes (L57-62, infinite recursion risk); `importJSON` drops children, only restores format/indent/direction (L71-80). |
| Block sync trigger (debounce? diff? per-block?)     | `SyncPlugin.tsx`: `registerUpdateListener`, skips `hydration`/`history-merge` tags, 600ms debounce (`SYNC_DEBOUNCE_MS`), then whole-`editorState.read()`: diffs `orderMapRef (Map<blockId,order>)` vs current root children for deletes + reorder detection (single moved block, `generateKeyBetween` from `fractional-indexing@^4.0.0`), per-block `blocksService.upsert({id, page:{connect}, type: lexicalTypeToBlockType, content, order})` and `blocksService.remove(id)` for missing. Dirty leaves→parent + dirty elements collected but reorder path only syncs the one moved block; text edits rely on dirty sets (note: `syncNode` calls inside `editorState.read` look dead — upserts for dirty text blocks are not actually invoked on that path; verify in P0.2/P1.4). `console.log` noise L31,134 present. |
| Hydration path                                      | `HydratePlugin.tsx`: once per mount, `blocksService.findByPage(pageId)` → sort by `order` (string compare) → prime `orderMapRef` → `JSON.stringify(block.content)` joined into `{"root":{"children":[...]}}` → `editor.parseEditorState` → `setEditorState(..., {tag:"hydration"})`. Empty pages skip. No migration of old JSON shapes. |
| Fractional indexing helper location                 | No repo helper; direct `import { generateKeyBetween } from "fractional-indexing"` in `SyncPlugin.tsx:9`, helper `computeOrder(orderMap, left/right)` L173-185. Server has no ordering helper; `blocksByPage` sorts `orderBy: {order:'asc'}` (`block.service.ts:68-73`). `Page` has no `position` column. |
| Panda preset location & token names                 | Preset `tuningWavesPreset` in `packages/design/src/preset.ts` (re-exported as `oatMilkPreset` naming mismatch in `packages/design/panda.config.ts`). Tokens: `src/tokens/{tokens,colors,spacing,sizes,typography,breakpoints,borders,shadows,keyframes,containers,aspect-ratios}.ts`; semantic colors `tomato…gold/ruby/iris/jade + gray/mauve/slate/sage/olive/sand/bronze` with `1-12 + alpha-1-12`, `base/_dark` pairs; numeric spacing scale `0-96`; breakpoints `sm640/md768/lg1024/xl1536/2xl1800`; fonts `body=Instrument Sans Variable, mono=IBM Plex Mono`. Frontend consumes via `packages/frontend/panda.config.ts` (`presets:[preset]`, `outdir: styled-system`, `globalCss body {bg gray.1, color gray.12}`); `Editor.tsx` uses `css()` from `styled-system/css`. Design package exports only `Button` from `src/ui/index.ts`. |
| Router / route files                                | TanStack Router (`@tanstack/react-router@^1.170.31`, plugin in `vite.config.ts`). Routes: `src/routes/__root.tsx` (wraps `layouts/Layout.tsx` → `AppWrapper theme="dark"` + `TopBar` + `Content`), `src/routes/index.tsx`, `src/routes/page/$pageId.tsx` → `screens/Page/PageScreen.tsx` → `PageContent.tsx` → `Editor`. Generated `src/routeTree.gen.ts`. Unused Vite template `src/App.tsx` still present. |
| Data fetching library                               | Hand-rolled `fetch` wrappers: `src/services/api/{page,block,shared}.ts` + `src/constants/api.ts`. No TanStack Query installed. `jotai@^2.20.2` is a dep but **unused** (zero imports). `handleResponse` throws on non-OK. Confirmed bugs: `page.ts:32 findOne` fetches `${API_BASE_URL}/${id}` (missing `pages/`); `constants/api.ts:1` hardcodes `http://localhost:3000/` (ignores `API_URL` env from compose); `block.controller.ts:24-53` `@Get(':id')` before `@Get('page/:pageId')` shadows the latter; `Editor.tsx:32` hardcoded `background:"deepskyblue"`. |
| Test runners                                        | `server`: Jest 30 (8 specs incl. mocked DI) + `test/jest-e2e.json` supertest e2e. `frontend`: Vitest 5 (1 spec). `shared`: Vitest 5 + `tsc --noEmit` (`tsconfig.json`, TS ~6.0.2) — 4 specs / 12 tests (`blocks`: registry + kind↔type maps; `text`: nested/formatting/code/empty/JSON-string; `pages`: DTO shapes). No Testing Library (not needed until component tests). `design`: no runner. `pnpm test` from root runs all three. |
| Docker services                                     | `docker-compose.yml`: `postgres:16` (**host 7100 → container 5432**, remapped per user — host 5432 belongs to another project), `server` (Dockerfile target `server`, 3000, in-container `DATABASE_URL` via `postgres:5432`), `app` (Dockerfile target `app`, `serve -s dist`, 5173→1338 host). `docker-compose.override.yml` (dev): server target `dev` + mounts `server/src,shared/src`; app target `dev` (`pnpm --filter frontend dev --host`, 1338), `VITE_API_URL=http://localhost:3000/`, `env_file: ./packages/frontend/.env` (`required:false`), mounts `frontend/src,public,shared/src,design/src`. Host-side DB URL uses `localhost:7100` (`packages/server/.env`, gitignored). No Dockerfiles at repo root; per-package Dockerfiles (`packages/{server,frontend}/Dockerfile`). |

---

## Decisions

_Append-only. Record anything that deviates from, or fills a gap in, PLAN.md._

| Date       | Task | Decision                                                                                                                          | Reason                                                                                                                                                                                                                                                                                       |
| ---------- | ---- | --------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-10-08 | P0.1 | D1: `Folder` model — **Keep but unused in v1**                                                                                    | `Folder` + `Page.folderId?` + `FolderController/Service` + 2 migrations exist; frontend never queries folders (`SidebarPages` uses `pagesService.findAll` only). Dropping now = destructive migration + API churn for zero v1 benefit. Keep schema/API frozen; sidebar/tree/search ignore folders; revisit in stretch (trash/favorites). |
| 2026-10-08 | P0.1 | D2: `Block.parentId` self-relation — **Keep column, treat blocks as flat top-level in v1**                                        | Column + FK (`onDelete SetNull`) exist but `SyncPlugin`/`HydratePlugin` only handle root-level children; nothing reads `parentId`. Dropping = destructive migration. Cheapest safe path: leave column, enforce flat blocks in app code; nesting comes from `Page.parentId` + `child_page` blocks per §3.1 (P1.1). Revisit sub-blocks post-v1. |
| 2026-10-08 | P0.1 | D3: Prisma `BlockType` enum — **Migrate: add `HEADING_1/HEADING_2/CODE/CHILD_PAGE`, retain existing values**                       | `BlockType` (`PARAGRAPH,LIST,TODO,IMAGE,VIDEO,BOOKMARK,CALLOUT,QUOTE`) mismatches planned `BlockKind` registry (`paragraph,heading1,heading2,callout,quote,code,child_page`). Additive enum migration in P1.1 is non-destructive; removing `LIST/TODO/…` now would orphan existing rows. Keep unused variants dormant; registry maps only v1 kinds. |
| 2026-10-08 | P0.1 | D4: `Block.searchableText` vs `Block.text` — **Keep column name `searchableText`, use as the FTS text projection**                | `searchableText String?` already exists with TODO comment; renaming to `text` is pure churn (migration + generated client + all readers) with no functional gain. P1.2 helper `extractPlainText` writes to `searchableText`; P5.1 builds `tsvector`/trigram indexes on it. Document alias in schema comment. |
| 2026-10-08 | P0.1 | D5: Data fetching — **Adopt TanStack Query; fetch wrappers become the queryFns, jotai stays unused**                              | Tree (`usePageTree/usePageChildren`), editor↔sidebar cache sharing, search debounce, and optimistic rename/icon/create all need cache invalidation — hand-rolled fetch + `useState/refresh-counter` (`SidebarPages.tsx:13,29`) can't do it cleanly. `jotai` is installed but has zero imports; standardizing on fetch+jotai would mean hand-building a cache. New dep justified; wrap `pagesService/blocksService` as queryFns in P3.1. |
| 2026-10-08 | P0.2 | Root scripts: `dev` (parallel frontend dev + server start:dev), `build`/`typecheck`/`lint`/`test` via `pnpm -r --if-present`, plus `db:generate` passthrough | `pnpm -r` runs in dependency order and skips packages without the script; README already told users to run `pnpm db:generate` but no such root script existed. Added minimal `typecheck` scripts to `server` (`tsc --noEmit`) and `frontend` (`tsc -b`); `shared`/`design` have none yet (P0.3/P1.2). |
| 2026-10-08 | P0.2 | `server` `lint` is now non-mutating; fixer moved to `lint:fix` | Old `lint` ran `eslint --fix`, so every verify pass could dirty the tree. Ran `lint:fix` once to clear 8 pre-existing prettier errors (`app.module.ts`, `block.controller.ts` upsert line). |
| 2026-10-08 | P0.2 | Jest: added `moduleNameMapper ^src/ → <rootDir>/` to `server` jest config | Source imports `src/prisma/prisma.service` (works via nest `baseUrl`), but jest `rootDir: src` had no mapping — all 6 service/controller suites failed to load. One-line test-infra fix, no source behavior change. |
| 2026-10-08 | P0.2 | Scaffold specs repaired with mocked deps; `app.controller.spec` expectation updated | Controller/service specs never provided constructor deps (scaffold rot). Services get `{ provide: PrismaService, useValue: {} }`, controllers a mocked service. `getHello()` returns `"It's note block time"`, not the scaffold `"Hello World!"` — spec now asserts the real string. |
| 2026-10-08 | P0.2 | Fixed ~45 pre-existing frontend `tsc` errors for a green baseline | `frontend` had `noUnusedLocals` violations everywhere (unused `React` imports under `react-jsx`, unused `props`), an untyped `menuRef` (`contains` on `never`), a template-string `Link to` (now typed `to="/page/$pageId" params`), and `SelectRootProps<string, boolean>` (now `<string, false>` per installed Base UI types — component is single-select). Required because `build` runs `tsc -b`. No behavior change intended. |
| 2026-10-08 | P0.2 | Compose override: `API_URL` → `VITE_API_URL: http://localhost:3000/`; `env_file` → `./packages/frontend/.env`; `constants/api.ts` reads `VITE_API_URL` (fallback `API_URL`, then localhost) with trailing-slash normalization | PLAN fix P0.2: Vite only exposes `VITE_*` to client code, and the browser cannot resolve the in-docker hostname `server` — value had to be `localhost` to preserve today's working behavior. `findOne` now uses `API_ENDPOINT_URL` (`…/pages/:id`); block `page/:pageId` route declared before `:id`; drag target line uses `blue.9` token. |
| 2026-10-08 | P0.2 | Postgres host port remapped `5432` → **`7100`** (`docker-compose.yml` only; container port unchanged) | Per user request: host 5432 is held by another project's postgres. Server's in-container `DATABASE_URL` (`postgres:5432`) untouched. Host-side `.env`/`.env.example` updated to `localhost:7100`. Verified `docker compose up -d`: postgres healthy, server + app respond, `/pages` round-trips through the DB. |
| 2026-10-08 | P0.3 | Vitest 5 (`^5.0.3`) in `frontend`+`shared`, `test: vitest run`, co-located `*.spec.ts`, no config files, no Testing Library | Latest Vitest declares `vite ^6.4 \|\| ^7 \|\| ^8` peer — compatible with repo `vite ^8.2.0` (verified via `pnpm view`). Defaults (node env, default include) suffice for trivial + upcoming pure-logic/node tests; add `jsdom`/Testing Library only when component tests land (P2/P3). Spec naming follows the existing server `*.spec.ts` convention. |
| 2026-10-08 | P1.1 | `Page.position` is **nullable as a P1.1→P1.3 interim** (backfilled for old rows; NOT NULL + server keygen in P1.3) | Column must exist with backfilled keys, but no creation path mints fractional keys yet. Required-now would break `PageCreateInput` call sites and force P1.3 generation logic early. Documented in schema comment. |
| 2026-10-08 | P1.1 | Enum values named `HEADING_1/HEADING_2` (not PLAN's illustrative `HEADING1/2`); **no `text` column added** (D4: `searchableText` is the projection) | UPPER_SNAKE matches existing `BlockType` style. D4 applied: migration adds zero text columns; `searchableText` got a doc comment instead. |
| 2026-10-08 | P1.1 | `shadowDatabaseUrl` added to `prisma.config.ts` (via `SHADOW_DATABASE_URL`, scratch `notesdb_shadow` DB) | Prisma 7 requires it for `migrate diff` on a migrations dir; non-interactive shell also rejects `migrate dev --create-only`, so the migration was authored via `migrate diff` SQL + hand-added backfill, applied with `migrate deploy`. Multi-value `ALTER TYPE ADD VALUE` applies fine in one transaction on PG16. |
| 2026-10-08 | P1.1 | Extended `BLOCK_TYPE_TO_LEXICAL` with `custom-heading-1/2`, `custom-code`, `custom-child-page` placeholders | New enum values broke the exhaustive `Record<BlockType, string>` type. Same convention as existing unimplemented entries (`custom-list`, …); real nodes land in P2.2–P2.6. No behavior change (`blockTypeToLexicalType` currently unused). |
| 2026-10-08 | P1.2 | New shared modules exposed ONLY via deep subpaths (`shared/blocks`, `shared/pages`, `shared/text`); `"."`/`"./types"` entries untouched | Proven failure: Node type-stripping (which nest dev/prod uses to load `shared` sources) does NOT map the TS-nodenext `.js`-suffix fiction — `export * from "./blocks.js"` in `index.ts` crashed at runtime. Deep subpaths resolve to explicit `.ts` files, which type-stripping loads. Verified in all three runtimes (ts-jest, vitest, plain node host+container). Convention: runtime imports use deep paths; `"."`/`"./types"` stay legacy (generated + example). |
| 2026-10-08 | P1.2 | `"type": "module"` added to `shared/package.json` (+ `.js` suffixes on `types.ts`/`example.spec.ts` imports) | Without it Node reparses `.ts` with a MODULE_TYPELESS warning (nondeterministic); with it, loading is deterministic and warning-free (verified). Side effect: nodenext tsc (TS2835) now requires explicit extensions on ALL relative imports — fixed the two pre-existing extensionless ones. Rebuilt dev images (manifests are baked, only `src` is mounted). |
| 2026-10-08 | P1.2 | `shared` gains `tsconfig.json` (strict, `erasableSyntaxOnly`, `types: []`) + `typecheck` script + TS ~6.0.2 devDep; DTOs are types-only, runtime validation deferred to P1.3 | `satisfies` maps and specs need a real typecheck (vitest only transpiles). `erasableSyntaxOnly` guards the Node type-stripping constraint (no enums/namespaces). No validation lib added — P1.3 decides (likely zod) when the 4xx requirement lands. No `verbatimModuleSyntax` (shared has no `"type"`… now module; dropped earlier to avoid CJS/ESM friction — erasable check suffices). |
| 2026-10-08 | P1.2 | `extractPlainText`: `link`/`autolink` inline, all other elements block separators | First version split linked text onto its own lines (caught by test). Lexical's only inline container elements are link/autolink (text-like nodes carry `text`); unknown elements default to block separators (safer for search: never glues unrelated blocks). |
| 2026-10-08 | P1.3 | zod `^4.6.5` in `shared` (schemas) AND `server` (parse helper); `fractional-indexing` on server | PLAN put DTO schemas in shared but no validator existed anywhere. zod has zero deps; schemas live in `shared/pages.ts` (inferred DTO types replace hand-written ones) for future frontend form reuse. Server lists zod directly so `import type { ZodType }` resolves (pnpm isolation). `fractional-indexing` (same `^4.0.0` as frontend) lets the server mint page/block keys with the same algorithm. Rebuilt dev images after dep changes (manifests are baked). |
| 2026-10-08 | P1.3 | `Page.position` stays nullable (revised; no second migration) | Minting dummy keys for nested pages just to satisfy NOT NULL would create misleading data. Null = nested/unordered-by-position (§3.1); roots always get server-minted keys. Schema comment updated. |
| 2026-10-08 | P1.3 | Restore is subtree-symmetric; DELETE/restore idempotent; GET detail returns archived pages | Undo-of-archive must restore the same subtree. Idempotency keeps sidebar "Undo" toast trivial (P3.5). Detail includes archived (UI decides fallback) with full ancestor breadcrumb. |
| 2026-10-08 | P1.3 | Custom `test/ts-transformer.js` (tsc transpile, decorator metadata on) for BOTH jest configs; e2e specs live in `src/**/*.e2e-spec.ts`; `test:e2e` = testRegex override; `jest-e2e.json` rewritten minimal | Root cause (proven by experiments): ts-jest's project-scoped transform silently skips workspace `shared/*.ts` (all green unit runs rode on a stale transform cache I deleted). Scope-free transpile cannot refuse; type safety stays in `pnpm typecheck`. Also handles pure-ESM `fractional-indexing`. `*.e2e-spec.ts` never matches unit `.*\.spec\.ts$`, so `pnpm test` stays DB-free. Old `test/app.e2e-spec.ts` moved to `src/` (greeting fixed) — `test/` now holds only config + transformer. |
| 2026-10-08 | P1.3 | HydratePlugin: skip unknown block types + prime order map from loaded blocks only | Until P2.6 registers `ChildPageNode`, a `child_page` block would crash `parseEditorState` for the whole parent page — and worse, sync would see the skipped block as "deleted" and hard-remove it. Temporary allowlist, replaced by the registry in P2.7. |
| 2026-10-08 | P1.4 | Block writes go through `prepare`-style validation in `BlockService`: registry-strict types, `searchableText` always server-computed, flat `childPageId` contract | Prisma `BlockCreateInput` has no `childPageId` scalar (relation-only), so the service/DTOs use `BlockUnchecked*` inputs (flat sync contract); `SyncPlugin` now sends `pageId` instead of `page:{connect}`. Unknown types (incl. dormant `LIST` etc.), missing targets (404), and link/type mismatches are 400. Server ignores client-sent `searchableText`. |
| 2026-10-08 | P1.4 | Link lifecycle: keep-on-omission, archive-on-unlink, restore-on-link | Same-type upserts without the field keep the stored link (reorder-safe); converting TO `child_page` requires an explicit target; converting AWAY drops the link and archives the old target; DELETE removes the row + archives. Archive/restore reuse `PagesService` (no duplication). Non-atomic across the two steps by design (validated first; retryable). GET `/blocks/:id` now 404s on missing (was 200-null). |
| 2026-10-08 | P1.4 | Unit + e2e jest configs share the transpile-only `test/ts-transformer.js` | Proving the P1.3 cache theory: after cache deletion, unit failed identically — ts-jest never transformed workspace sources here. Both configs now use the scope-free transpiler (types via `pnpm typecheck`). Also handles ESM-only `fractional-indexing`. |
| 2026-10-08 | P2.1 | `nodes/block.ts`: `createBlockId/getBlockId/setBlockId/readBlockId/stampBlockJSON/exportChildrenJSON/convertBlock`; `ParagraphNode` + `SyncPlugin` consolidated onto them | Lexical stays frontend-only (no Lexical dep in `shared`). `convertBlock(editor, source, factory)` owns its single `editor.update` (must be called outside one — nested updates queue silently); moves (never clones) children; copies format/indent/direction; returns the new key; rejects detached/root/non-element sources. |
| 2026-10-08 | P2.1 | `importJSON`-drops-children is NOT a bug — no change made | Verified in installed Lexical 0.49.0 (`$parseSerializedNodeImpl` appends parsed children after `importJSON` returns). Round-trip test proves hydration restores id + full inline tree. The REAL bug was `exportBlock` self-recursion (→ stack overflow on any non-inline child) compounded by `exportJSON` leaving `children: []` — fixed by descending recursion. Fixture `clone()` must preserve `__key` (Lexical verifies in dev); same holds for `CustomParagraphNode.clone` (already correct). |
| 2026-10-08 | P2.1 | Conversion matrix covers paragraph + 2 fixtures; single-update proven by update-listener counting | Real H1/H2/quote/callout/code nodes don't exist yet (P2.2–P2.5), so "every pair" is proven on the mechanism (9 pairs incl. identity) — P2.7 extends the matrix to all real node pairs. No `@lexical/history` dep added: 1 update ⇒ 1 history entry is framework contract; listener count asserts exactly 1. |
| 2026-10-08 | P2.2 | Two classes (`CustomHeading1Node/H2`, one file) + single dispatching `replace` config; no `withKlass`; h3+ downgrades to H2 | Registration is keyed by replaced type — two configs would overwrite each other. `withKlass` can't cover two classes (and nothing subscribes to stock `HeadingNode`, verified in our src). Downgrade keeps pasted/markdown h3+ content persistent instead of crashing on an unregistered type. |
| 2026-10-08 | P2.2 | `@lexical/markdown@0.49.0` added (exact); local `MarkdownPlugin` registers only `HEADING` | Shortcuts are an explicit Done-when bullet with no in-repo facility. Stock plugin component would drag in `@lexical/extension` too — direct `registerMarkdownShortcuts` needs just markdown. QUOTE/CODE transformers join in P2.3/P2.5. Styling via `theme.heading` Panda classes (semantic tokens, light/dark-safe). |
| 2026-10-08 | P2.3 | `CustomQuoteNode` (single class, `withKlass` SET) + `QUOTE` transformer | One class covers all cases so the withKlass contract holds — stock QuoteNode transforms/listeners inherit properly. Styling: left-border + padding + gray.11 via Panda tokens. No new deps (reuses P2.2's markdown package). |
| 2026-10-08 | P2.4 | `CustomCalloutNode extends ElementNode` (no stock base, no replace config) + variant toggle button + `CalloutTogglePlugin` | Styling via direct Panda classes (stock `createDOM` isn't inherited, unlike headings). Toggle cycles variants preserving emoji; emoji editing UI deferred to P2.4→P4.2 (block menu reuses P3.2's picker) — data path (field, setters, persistence) lands now. Transformer accepts `note` alias → info; export mirrors it. Module-level `dependencies` must sit below the class (TDZ). |
| 2026-10-08 | P2.5 | `CustomCodeNode extends CodeNode` (code-core) + `CodeHighlightPlugin` (`registerCodeHighlighting` = highlight + Tab handlers); visual language selector deferred to P4.2 | 0.49 split code into core/prism; `@lexical/code` re-export verified working in browser AND node (no dep churn). Highlight theme via Panda semantic tokens. Selector UI needs reconciler-safe placement — same call as callout emoji: language model + fence capture + theme ship now; picker joins P4.2's per-block controls. Tab/Enter are stock behaviors wired by registration (manual script). |
| 2026-10-08 | P2.6 | `CustomChildPageNode extends DecoratorNode` (atomic, `isInline false`, `isIsolated true`) + `ChildPageBlock` component + page-change bus | Decorators mount automatically via `RichTextPlugin` — zero wiring. Live updates via interim `CustomEvent`-free typed bus in `services/api` (P3.1 replaces with Query subscriptions); emit on create/update/delete. `SyncPlugin` sends top-level `childPageId` (P1.4 contract). `convertBlock` now rejects non-element targets (docs already claimed it). Node file is `.tsx` (JSX `decorate`). |
| 2026-10-08 | P2.7 | Hydration set derived from the shared registry; 6×6 real-node conversion matrix; no JSON migration needed | `KNOWN_LEXICAL_TYPES` = registry kinds → lexical types (replacing the hand list; grows with the registry). Fixture block classes replaced by real nodes (43 conversion tests). Stored dev JSON already matches current shape (`blockId` present; missing ids get minted). Drag/reorder is type-agnostic by construction — manual all-types script covers it. |
| 2026-10-08 | P3.1 | TanStack Query v5 (`@tanstack/react-query`, React 19 compatible) + `hooks/usePages.ts` + `lib/queryClient.ts`; page bus retired | Hooks: tree/children(lazy)/detail + create/rename/icon/archive/restore mutations with snapshot-rollback optimistic updates; cache keyed by shape (`detail` vs arrays). `ChildPageBlock` now reads `usePageDetail` — sidebar mutations update embedded cards via the shared cache, replacing the interim bus (deleted). Service layer moved to shared DTOs + new endpoints. Tests need jsdom + Testing Library (added as devDeps per P0.3 provision). |
| 2026-10-08 | P3.2 | `PageIcon` + `EmojiPicker` (Base UI Popover + `emoji-picker-react`, lazy) in `components/page/` | Chose emoji-picker-react (single dep, native style, search/categories/recents/tones built in, Theme enum). Stock plugin component would drag `@lexical/extension` — direct `registerMarkdownShortcuts`-style usage avoided; here direct `Popover` parts used (verified `render`-less button API from installed d.ts). epr default-exports the picker (lazy() directly). Placed in frontend, not design-system: design pkg has no test/lint/typecheck wiring for stateful third-party components. "Reflected everywhere" partially transfers to P3.3/P3.4 (no sidebar/header yet); `ChildPageBlock` wired to `PageIcon` now. |
| 2026-10-08 | P3.3 | Sidebar rebuilt as a tree on P3.1 hooks (`SidebarPages` + `PageTreeRow`) | Notion behavior: icon↔chevron swap on row hover/focus-within/expanded via Panda nested selectors (no per-row state); toggle is a real button (keyboard/touch); childless rows render plain icons; `+` button hover/focus-visible + always-on for `(hover: none)` touch. Keyboard: arrows expand/collapse/navigate, Enter opens natively on links; Up/Down move between rows. Expanded set in versioned localStorage; create auto-expands + navigates. Router mocked in specs — real navigation covered by P7.1 flows. |
| 2026-10-08 | P3.4 | `PageHeader` (breadcrumbs + icon button + debounced title) replaces the placeholder heading | Title input syncs from cache when unfocused, saves via `useRenamePage` (500ms lodash.debounce, already a dep), reverts empties locally. Icon button drives `EmojiPicker` → `usePageIcon` (set/clear). Breadcrumb links to ancestors. All writes flow through the shared cache → sidebar/header/cards update together. Fixed the `INEFFECTIVE_DYNAMIC_IMPORT` on epr (type-only static imports; real 333 kB lazy chunk). |
| 2026-10-08 | P3.5 | Archive UX via shared `useArchiveFlow` + Base UI Toast/Menu/Dialog; row menu owns icon changes | `hooks/useArchiveFlow.ts` — archive → toast with Undo (restore) → redirect when the open page was archived (parent, else fallback root, else `/`). `components/ui/Toaster.tsx` — `ToasterHost` mounted once in `Layout` above router content; `useToastManager` lives on the `Toast` namespace (not the `toast` barrel — fixed). `PageRowMenu` — Base UI Menu with Rename / Change-icon (EmojiPicker embedded, set/clear) / Delete; sidebar confirms only when `hasChildren`, header confirms when children exist, both show archived banner with Restore in header. |
| 2026-10-08 | P4.1 | `BlockHandlePlugin` wraps the drag plugin: `+` insert-below + `⋮` trigger, focus supplement, ResizeObserver repositioning | Click-vs-drag is the browser's native drag threshold (plugin's `draggable` wrapper; no mousedown prevention, preserving its blur/focus restore). `⋮` click selects the block (range for elements, node selection for decorators — `DecoratorNode` has no `select()` in 0.49) and fires `onOpenMenu` where the P4.2 popover attaches. Positioning mirrors plugin math (`SPACE=4`, first-line centering; zoom assumed 1). `isOnMenu` covers only the handle root — P4.2 popover must join it. Helpers live in `plugins/blockHandle.ts` (keeps `only-export-components` clean). |
| 2026-10-08 | P4.2 | Block menu: registry turn-into + insert/duplicate/delete; SyncPlugin dirty-block fix (required) | Menu (`BlockMenu` + ops in `blockMenuOps.ts`): turn-into from `TURN_INTO_TARGETS` (registry minus child_page, current checked), insert paragraph, duplicate (exportBlock round-trip, fresh id, clone selected), delete (SyncPlugin delete → archive lifecycle). Child pages hide turn-into/duplicate. Grip is now the Base UI `Menu.Trigger`; popover portals inside the handle root (isOnMenu holds). Filter input stops keys natively (menu typeahead would swallow them). **SyncPlugin was only syncing drag-moves + deletes** — text edits/inserts/conversions never reached the DB (dirtyBlockIds computed but unused; proven by failing tests). Fix upserts every dirty top-level block; reorder branch kept (now usually a no-op). |
| 2026-10-08 | P4.3 | Slash picker on `LexicalTypeaheadMenuPlugin`, sharing P4.2's registry list + filter | Trigger restricted to slashes on otherwise-empty blocks (`slashTriggerBlockKey`: full block text must be `"/"+query`); options from `filterTurnIntoOptions` (labels + keywords, shared with `BlockMenu`). Cursor-anchored portal (like the default renderer — never reassign the plugin's anchor ref). `onSelectOption` runs inside the plugin's update: capture key inline, `closeMenu`, defer `applySlashOption` past commit (convert owns its update; 2 undo steps, documented). jsdom needs Range-rect + ResizeObserver stubs (documented in spec). |
| 2026-10-08 | P5.1 | Search indexes: `searchTsv` generated column + GIN, `pg_trgm` + title trigram GIN, NULL backfill | Migration `20261008181000_search_indexes` (hand-authored like P1.1): `CREATE EXTENSION pg_trgm`; backfill `searchableText` from Lexical JSON via `jsonb_path_query(content,'$.**.text')` (NULL rows only — 10 of 18 dev rows); `searchTsv tsvector GENERATED ALWAYS AS (to_tsvector('english',coalesce(...))) STORED` + GIN; trigram GIN on `Page.title`. Schema declares `Unsupported("tsvector")` (type mapping only). Rollback documented in the migration header (manual; Prisma has no downs). **Verified `migrate diff` is NOT clean**: it flags both GIN indexes + the generated expression for removal — diff output must never be applied blindly (also noted in schema comment). |
| 2026-10-08 | P5.2 | `GET /search` (titles via trigram ILIKE, content via `@@` + rank + `<mark>` headlines, grouped, archived-excluded) | One `SearchService` file, static SQL with bound params only (`tsquery` built from sanitized word tokens). Title match = ANY token substring (trigram-indexable); content = ALL tokens AND with last-token prefix; title hits rank first, then max block rank, then recency (10 pages / 3 snippets). Empty query → recent pages, same shape. Shared `search.ts` (`SearchHit`, limits, tokenize/tsquery builders) exported via `./search` for the P5.3 modal. |
| 2026-10-08 | P5.3 | Search modal: Cmd/Ctrl+K + sidebar button, debounced `useSearch`, keyboard nav, mobile full-screen | `SearchModalProvider` in `Layout` (shortcut + open state via `useSearchModal`); Base UI Dialog (native Escape/focus-trap), 250ms debounced query, arrows/Enter navigation, loading/empty/error+retry states, empty query shows recents. Rows link to pages with icon, client-resolved breadcrumbs (cached `usePageDetail`), first snippet via `sanitizeSnippet` (mark-only `<mark>` allowlist, unwraps the rest). Popup is full-screen on mobile, top-anchored card on md+ (Panda responsive objects, drawer-recipe precedent). |
| 2026-10-08 | P6.1 | PWA shell: `vite-plugin-pwa@2` generateSW + manifest + icons + update prompt + offline banner | `src/lib/pwa.ts` (tested data): manifest (Noteblock, token `#fcfcfc` colors, 192/512/maskable PNGs generated via throwaway PIL script), precache shell+assets, `NetworkOnly` API rule (origin-agnostic `isApiRequest`). `useRegisterSW` behind `lib/pwaRegister` seam (virtual id unmockable in vitest); `UpdatePrompt` (prompt-type update → Reload) + `OfflineBanner` (amber, online/offline events) mounted in `Layout`; title → Noteblock. `workbox-window` added as direct dep (pnpm can't resolve it from the virtual module otherwise — build failed before). |
| 2026-10-08 | P6.2 | Responsive shell: viewport-fit, safe areas, drawer dismisses on navigate | `viewport-fit=cover` in `index.html`; safe-area insets via inline `style` (Panda can't express `env()` — §3.7 exception) on the drawer popup (left) and the full-screen search modal (top/bottom); `100dvh`/`100dvw` already used everywhere fixed (audited: no `100vh` left). Sidebar stays an overlay drawer at all breakpoints with swipe/backdrop; now closes on every navigation (pathname effect) and its trigger/close are labeled. Tried `key={pathname}` remount instead — leaves stale portal DOM, reverted. 360px + keyboard-shift left as manual scripts. |
| 2026-10-08 | P6.3 | Touch: 44px targets on `(hover: none)`, long-press drag shim, popover guards | Touch targets raised to 11 units (44px) under `@media (hover: none)` only — block handle, sidebar toggle/add/menu/new-page/search, header icon+menu, both menu item sets, dialog buttons, toaster actions, drawer close; desktop density untouched. `mobile-drag-drop` (lazy dynamic import, touch-only, `holdToDrag: 350`) shims HTML5 DnD for the drag plugin; handle buttons get `touchAction: none`. Tap-to-reveal already works via the P4.1 focusin supplement (tap focuses the block). EmojiPicker popup capped at `90vw`. Long-press drag needs real touch (manual script). |
| 2026-10-08 | P7.1 | Coverage audit + fills: hydration round-trip, conversion sync, snippet cap, 3-level nesting | Audit: nodes/conversion/tree/search well covered; gaps were hydration (no spec), conversion persistence, snippet cap, deep nesting. Added `HydratePlugin.spec` (7-type reload incl. decorator via mocked cache, unknown-skip, empty), SyncPlugin conversion-sync test (async-act lesson: non-discrete commits need async flush), search snippet-cap e2e, pages 3-level breadcrumb + multi-child order e2e. Removed HydratePlugin's leftover `console.log`s. Flows without Playwright stay on jsdom integration specs + manual scripts. |
| 2026-10-08 | bugfix | `nextRootPosition` tolerates legacy P1.1 backfill keys; CORS reflects request origin | User-reported: sidebar create always 500'd (`invalid order key head: 0` — `generateKeyBetween` throws on `00000001`-style keys, and all 4 dev rows carry them). Fix starts a fresh `a0…` chain that sorts after legacy rows (digits < letters); regression e2e seeds a legacy row then asserts create + tree order. E2e never caught it (test DB starts empty). CORS: fixed `http://localhost:1338` broke the app served via `:5173` or `127.0.0.1`; `origin: true` reflects (fine for single-user local app). `childBlockOrder` has the same latent shape but stored block orders are all valid — left alone. |

---

## Blockers

_Remove an entry once resolved (note the resolution in the session log)._

| Task | Blocker | Needs from human |
| ---- | ------- | ---------------- |
|      |         |                  |

---

## Backlog / follow-ups

_Out-of-scope ideas and tech debt discovered along the way. Do not implement without approval._

- [ ] _example: Extract `useDebouncedCallback` into shared — noticed duplicated in 3 places (P3.4)_
- [ ] `SyncPlugin` `exhaustive-deps` warning + suspected dead dirty-text upsert path (upserts only fire for the one detected moved block) — revisit in P1.4

---

## Manual test scripts

_Add as features land. Used for P6.3 and P7.\*._

- [ ] _Create nested page 3 levels deep → appears in sidebar, breadcrumbs, and parent document_
- [ ] _Type `# ` → H1 and `## ` → H2 in the editor → styled distinctly → reload persists → convert paragraph→heading→undo keeps content_
- [ ] _Type `> [!warning] ` → warning callout with tinted background → click its icon → variant cycles (light + dark); reload persists_
- [ ] _Type ` ```ts ` + Enter → TypeScript code block with highlighting → Tab indents, Enter adds a line → reload persists (light + dark)_
- [ ] _Create a child page (API/sidebar) → parent shows icon+title card → click navigates → rename in sidebar updates the card live → delete the card block archives the child_
- [ ] _Page with one of each block type (paragraph, H1, H2, callout, quote, code, child page) → reload unchanged, no console errors → drag-reorder every block → persists_
- [ ] _Change page icon → updates sidebar, header, child-page block_
- [ ] _Archive a page with children via sidebar (confirm) → subtree archived → toast Undo restores → archiving the open page redirects to parent_
- [ ] _Convert paragraph → each block type → undo → content intact_
- [ ] _Search by title and by body text → navigate to result_
- [ ] _Install PWA; open offline_
- [ ] _360px width: drawer sidebar, block menu via touch_
- [ ] _Touch (emulated or device): tap a block → handle appears → long-press handle (≈350ms) → drag reorders → all row/menu/dialog buttons ≥44px → emoji picker fits without h-scroll_
- [ ] _Hover a block → `+`/`⋮` handle appears at first-line height → click `+` inserts + focuses a paragraph below → click `⋮` selects the block → drag the handle reorders (no menu opens, no click fires) → type to grow the block, handle tracks height_
- [ ] _Open the block menu on each block type → turn into each other type (undo restores) → duplicate → delete → reload: DB matches the document_
- [ ] _Type `/` on an empty block → picker with all 6 types → type `hea` → H1/H2 only → Enter converts, `/hea` gone, caret in heading_

---

## Session log

_Newest first. One entry per working session. Keep entries short and factual._

### Template (copy for each session)

```md
### YYYY-MM-DD — <agent|human> — <task IDs>

**Goal:** <one line>
**Outcome:** <done / partially done / blocked>
**Changes:**

- <path> — <what and why>
  **Verification:** <commands run and results>
  **Decisions:** <links to the Decisions table rows, or "none">
  **Follow-ups:** <anything left; mirror into Backlog if out of scope>
```

### Entries

### 2026-10-08 — agent — P7.1

**Goal:** Fill test gaps (round-trips, conversion, sync, search, tree).
**Outcome:** done.
**Changes:**

- `plugins/HydratePlugin.spec.tsx` (new, 3 tests) — 7-type reload round-trip (scrambled storage order, ids/order map asserted, decorator via mocked query cache), legacy-type skip without priming, empty pages. Also removed the plugin's two `console.log`s.
- `plugins/SyncPlugin.spec.tsx` (+1) — converted block syncs its new type (lesson: non-discrete `editor.update` commits need `await act(async…)`; sync `act` left the old state flushing).
- `search.e2e-spec.ts` (+1) — snippet cap ≤3 over 5 matching blocks.
- `pages.e2e-spec.ts` (+1) — 3-level breadcrumb chain + second-child block ordering.
  **Verification:** frontend 163/163 (incl. 5 new); e2e 21/21 (incl. 2 new); `pnpm typecheck/lint/test/build` green (lint 0 errors; fixed 2 spec type errors + 1 prettier quote style via `--fix`).
  **Decisions:** P7.1 row (audit outcome, async-act lesson).
  **Follow-ups:** P7.2 performance (1000-block page, sync batching, sidebar refetch audit).

### 2026-10-08 — agent — P6.3

**Goal:** Touch ergonomics (targets, tap-reveal, long-press drag, small-screen popovers).
**Outcome:** done (device/emulation pass left as a manual script).
**Changes:**

- `mobile-drag-drop` dep (justified: HTML5 DnD is mouse-only; the standard shim; lazy + touch-gated) + `Editor.tsx` init effect (`holdToDrag: 350`, dynamic import → own 10.8 kB chunk, desktop untouched).
- 44px `(hover: none)` minimums on all primary touch controls (handle, sidebar, header, menus, dialogs, toaster, drawer close, search button); `touchAction: none` on handle buttons; `90vw` cap on the emoji popover.
- Tap-reveal needs no code (P4.1 focusin supplement covers tap-focus).
  **Verification:** `pnpm typecheck/lint/test/build` + e2e 19/19 green (lint 0 errors; Sidebar warning documented). No unit tests (layout/touch-only paths); manual script extended with touch steps.
  **Decisions:** P6.3 row (dep justification, hover-none strategy, no-test note).
  **Follow-ups:** Phase 7 hardening (P7.1 test pass first).

### 2026-10-08 — agent — P6.2

**Goal:** Responsive shell gaps (viewport, safe areas, drawer UX).
**Outcome:** done (360px + keyboard-shift left as manual scripts).
**Changes:**

- `index.html` — `viewport-fit=cover`.
- `Sidebar.tsx` — closes on pathname change (effect; accepted lint warning documented), labeled trigger/close buttons.
- `SearchModal.tsx` + drawer popup — `env(safe-area-inset-*)` via inline `style` (Panda can't express `env()`).
- `Sidebar.spec.tsx` (new, 1 test) — trigger label + dismiss-on-navigate.
- Audit: `100dvh` everywhere fixed (no `100vh`); popovers/menus min-widths ≤320px; code blocks contain their own x-scroll.
  **Verification:** frontend 159/159 (incl. 1 new); `pnpm typecheck/lint/test/build` + e2e 19/19 green (lint 0 errors; 1 documented new warning). Reverted a `key={pathname}` remount (stale portal DOM).
  **Decisions:** P6.2 row (effect over remount, style-prop exception).
  **Follow-ups:** P6.3 touch ergonomics (44px targets, tap-to-reveal handle, long-press drag, bottom sheets).

### 2026-10-08 — agent — P6.1

**Goal:** Installable PWA shell with offline state and update prompt.
**Outcome:** done (device install + real offline walkthrough left as manual scripts).
**Changes:**

- Deps: `vite-plugin-pwa@2` (dev) + `workbox-window` (direct dep — pnpm resolution fix); images rebuilt.
- `public/icons/` (new PNGs: 192/512/maskable via throwaway PIL script, since deleted; rerun documented here) + `src/lib/pwa.ts` (manifest/workbox data, 4 tests) + `vite.config.ts` wiring + title.
- `src/lib/pwaRegister.ts` + `src/pwa-register.d.ts` (virtual-module seam + types).
- `components/pwa/` (new): `UpdatePrompt` (prompt-type reload) + `OfflineBanner` (amber, clear no-sync message), 3 interaction tests; both mounted in `Layout`.
  **Verification:** frontend 158/158 (incl. 7 new); `pnpm typecheck/lint/test/build` + e2e green (lint 0 errors); `vite preview` on `dist`: manifest JSON, sw.js, and `rel="manifest"` all 200; dev stack rebuilt and serving (title live).
  **Decisions:** P6.1 row (seam, NetworkOnly, icon regeneration note).
  **Follow-ups:** P6.2 responsive layout (off-canvas drawer, `viewport-fit=cover`, `100dvh`, no h-scroll at 360px).

### 2026-10-08 — agent — P5.3

**Goal:** Search modal wired to P5.2.
**Outcome:** done (live keystroke + small-screen pass left as manual scripts).
**Changes:**

- `services/api/search.ts` + `hooks/useSearch.ts` (new, 2 hook tests) — query key `["search", q]`, 30s stale, enabled-gated by modal open.
- `hooks/useSearchModal.ts` (new) — context + hook for the global open state.
- `components/search/SearchModal.tsx` (new) — provider (Cmd/Ctrl+K, state) + dialog: debounced input, arrows/Enter, rows (icon/title/breadcrumb/snippet), loading/empty/error+retry, recents on empty query; responsive full-screen→card.
- `components/search/sanitizeSnippet.ts` (new, 4 tests) — `<mark>`-only allowlist.
- `components/search/SearchModal.spec.tsx` (new, 4 tests, mocked hooks/router) — shortcut open/close, debounce→query, snippet `<mark>`, arrow+Enter navigation, error retry.
- `layouts/Layout.tsx` — provider mount; `SidebarContent` — Search button.
  **Verification:** frontend 151/151 (incl. 10 new); `pnpm typecheck/lint/test/build` + e2e 19/19 green (lint 0 errors, pre-existing warnings only). Fixed en route: `WebkitBoxOrient` not in Panda types (maxHeight clamp instead — also caught a stale `tsc -b` incremental pass; use `--force` when suspicious), cursor-reset effect → reset on keystroke (oxlint set-state rule).
  **Decisions:** P5.3 row (provider placement, breadcrumb resolution, snippet policy, responsive shape).
  **Follow-ups:** Phase 6 PWA/mobile (P6.1 shell first — needs `vite-plugin-pwa`, not installed).

### 2026-10-08 — agent — P5.2

**Goal:** `GET /search` endpoint with grouped, ranked, highlighted results.
**Outcome:** done.
**Changes:**

- `shared/search.ts` (new, +`./search` export, 7 unit tests) — `SearchHit`, limits (10/3), `tokenizeSearchQuery` (unicode words; drops SQL/quotes), `buildTsQuery` (AND + last-token prefix).
- `server/src/search/` (new: service + controller, wired into `AppModule`) — single static `$queryRaw` (CTEs for ranked blocks/headlines, title ILIKE-ANY, archived excluded everywhere, title-first/rank/recency ordering); empty query → recent pages.
- `server/src/search/search.e2e-spec.ts` (new, 8 tests) — title hit, content hit + `<mark>` snippet, both-ordering, last-token prefix, archived exclusion, special chars, injection (table intact), empty query recency.
  **Verification:** e2e 19/19 (incl. 8 new); shared 23/23; `pnpm typecheck/lint/test/build` green (lint 0 errors after `eslint --fix` on the new service; pre-existing warnings only).
  **Decisions:** P5.2 row (single-file SQL, title-ANY vs content-ALL semantics, empty→recent).
  **Follow-ups:** P5.3 search modal (Cmd/Ctrl+K, debounced, keyboard nav, mobile full-screen).

### 2026-10-08 — agent — P5.1

**Goal:** Search index migration (tsvector + trigram) with backfill and proof.
**Outcome:** done.
**Changes:**

- `server/prisma/schema.prisma` — `Block.searchTsv Unsupported("tsvector")?` (type mapping only + diff warning comment); client regenerated.
- `server/prisma/migrations/20261008181000_search_indexes/migration.sql` (new) — extension, NULL-only backfill, generated column + both GIN indexes, header documents rollback + diff caveat.
- Deployed via `migrate deploy` to BOTH `notesdb` (dev: 18/18 vectors, 10 backfilled) and `notesdb_test`.
- EXPLAIN proof on seeded `notesdb_test` (500 pages/1000 blocks): `searchTsv @@ to_tsquery` → Bitmap Index Scan naturally; title `%` and `ILIKE '%…%'` → Bitmap Index Scan on the trigram index (shown with `enable_seqscan=off`; the 501-row table seq-scans by cost at this scale).
  **Verification:** `prisma validate`; e2e 11/11 (truncate-compatible); `pnpm typecheck/lint/test` green (lint 0 errors, pre-existing warnings only). `migrate diff` check run deliberately to document its flags.
  **Decisions:** P5.1 row (generated column, backfill scope, diff caveat).
  **Follow-ups:** P5.2 search endpoint (`GET /search`, parameterized raw SQL, grouped results).

### 2026-10-08 — agent — P4.3

**Goal:** Slash-command picker sharing P4.2's type list.
**Outcome:** done (real keystroke flow left as a manual script).
**Changes:**

- `plugins/SlashMenuPlugin.tsx` (new) — `LexicalTypeaheadMenuPlugin` with `/` trigger (empty blocks only), themed cursor-anchored portal renderer, arrows/Enter/Escape native.
- `plugins/blockMenuOps.ts` — gained `filterTurnIntoOptions` (shared with `BlockMenu`, which now uses it), `SlashOption`, `slashTriggerBlockKey`, `applySlashOption` (convert + clear + caret; 2 undo steps).
- `plugins/SlashMenuPlugin.spec.tsx` (new, 6 tests) — filter incl. ``` keyword, trigger match/bare/reject, apply (type cleared, caret placed), full trigger→filter→Enter→convert integration (jsdom Range/ResizeObserver stubs).
- `Editor.tsx` — mounted `SlashMenuPlugin`.
  **Verification:** frontend 141/141 (incl. 6 new); `pnpm typecheck/lint/test/build` + e2e 11/11 green (lint 0 errors, pre-existing warnings only). Real `/`-typing left as a manual script (jsdom can't drive Lexical input).
  **Decisions:** P4.3 row (empty-block restriction, sharing shape, portal pattern, deferral, stubs).
  **Follow-ups:** Phase 5 search (P5.1 index migration first).

### 2026-10-08 — agent — P4.2

**Goal:** Block menu content (turn-into, insert, duplicate, delete) with DB persistence.
**Outcome:** done (live pointer/DB flow left as a manual script).
**Changes:**

- `plugins/blockMenuOps.ts` (new) + spec (10 tests) — `getBlockKind` (lexical→BlockType→kind, null for nested/legacy), `TURN_INTO_TARGETS` (registry-derived), `turnBlockInto` (convertBlock, null for child_page/nested), `duplicateBlock` (exportBlock round-trip, fresh id, variant/language preserved, child_page refused), `deleteBlock`.
- `plugins/BlockMenu.tsx` (new) + spec (5 tests) — Base UI menu: filter (labels + keywords), current-type check, child-page hiding, callbacks, Escape-close with focus return. Filter keys stopped natively (Base UI typeahead swallows them otherwise).
- `plugins/BlockHandlePlugin.tsx` — grip is now `Menu.Trigger`; controlled Root + in-handle Portal (`container={menuRef}`) + right-anchored Positioner; actions run ops then close.
- `plugins/SyncPlugin.tsx` — **fix (required by Done-when):** upsert every dirty top-level block each flush (text/insert/convert previously never synced; deletes + drag-moves already worked). Dropped the two `console.log`s, resolved the stale `@TODO`.
- `plugins/SyncPlugin.spec.tsx` (new, 3 tests) — text edit, insert (order `a1`, map primed), delete; caught two real issues during dev (RichText initial paragraph needs `clear()`; insert dirties the sibling too).
  **Verification:** frontend 135/135 (incl. 18 new); `pnpm typecheck/lint/test/build` + e2e 11/11 green (lint 0 errors, pre-existing warnings only; one new spec-harness warning fixed). Undo is one step by construction (single `editor.update` per op; history contract per P2.1).
  **Decisions:** P4.2 row (trigger design, portal placement, filter fix, sync fix + kept reorder branch).
  **Follow-ups:** P4.3 slash command (reuses `BlockMenu` + `TURN_INTO_TARGETS`); undo doesn't sync to DB (`history-merge` skip — pre-existing, note for P7.1).

### 2026-10-08 — agent — bugfix (user-reported: sidebar create + CORS)

**Goal:** Fix "can't create pages" (500) and CORS rejection on alternate origins.
**Outcome:** done, verified live, server restarted.
**Changes:**

- `server/page/page.service.ts` — `nextRootPosition` catches `generateKeyBetween` throw on legacy keys, starts fresh chain.
- `server/page/pages.e2e-spec.ts` — regression test (legacy `00000001` seed → create 201 → tree order `['Legacy', 'Fresh']`).
- `server/main.ts` — CORS `origin: 'http://localhost:1338'` → `origin: true` (reflect).
  **Verification:** e2e 11/11 (incl. new regression); server typecheck/lint clean (pre-existing warnings only); live: two `POST /pages` → `a0`, `a1`; `Origin: :5173` now reflected; repro rows hard-deleted from dev DB (4 legacy rows intact).
  **Decisions:** bugfix row (fallback ordering, reflect rationale, childBlockOrder left alone).
  **Follow-ups:** none — P4.2 next.

### 2026-10-08 — agent — P4.1

**Goal:** Block handle (`+` insert + `⋮` menu trigger) on the drag plugin for every block type.
**Outcome:** done (pointer/touch behavior left to manual scripts).
**Changes:**

- `plugins/blockHandle.ts` (new) — `positionHandle`/`hideHandle` (mirrors plugin math), `readAnchoredBlockKey` (climbs nested DOM to top-level key), `insertParagraphBelow` (single-update insert + caret, top-level only), `selectBlock` (range vs node selection).
- `plugins/BlockHandlePlugin.tsx` (new) — `BlockHandleButtons` (`+`/`⋮`, BiPlus/BiDotsVerticalRounded, token styling, toolbar role) + wrapper: hover via plugin `onElementChanged`, `focusin/out` supplement (plugin is mousemove-only), ResizeObserver repositioning, `⋮` selects then fires `onOpenMenu` (P4.2 attaches popover).
- `plugins/BlockHandlePlugin.spec.tsx` (new, 13 tests) — positioning math incl. line-height fallback, anchor resolution incl. nested climb, insert below all 5 element/decorator kinds + refusals, element + decorator selection, button wiring + null no-op.
- `Editor.tsx` — inline `::` stub replaced by `<BlockHandlePlugin>`; moved styles/refs deleted.
  **Verification:** frontend 117/117 (incl. 13 new); `pnpm typecheck/lint/test/build` + e2e 10/10 green (lint 0 errors, pre-existing warnings only). Real pointer drag-vs-click + touch left as manual scripts.
  **Decisions:** P4.1 row (native threshold, decorator selection, focus supplement, helper split, isOnMenu note).
  **Follow-ups:** P4.2 menu content (Turn-into from `BLOCK_TYPES`, insert-below picker, duplicate, delete; popover must join `isOnMenu`).

### 2026-10-08 — agent — P3.5

**Goal:** Page actions & archive UX (row/overflow menu, confirm, redirect, toast Undo).
**Outcome:** done.
**Changes:**

- `hooks/useArchiveFlow.ts` (new) + spec (2 tests) — shared archive flow: toast with Undo (restore) + redirect of the open page to parent/fallback/`/`; no redirect for background rows.
- `components/ui/Toaster.tsx` (new) — `ToasterHost` (`Toast.Provider` + viewport) mounted in `layouts/Layout.tsx` so feedback survives navigation; Undo rides on toast `data`.
- `components/Sidebar/modules/PageRowMenu.tsx` (new) — row overflow menu (Rename / Change-icon via embedded `EmojiPicker` / Delete); `SidebarPages` row adds inline rename input (Enter commits, Escape cancels) + `ConfirmArchiveDialog` for `hasChildren`, direct archive otherwise, auto `fallbackId` = first root.
- `components/page/ConfirmArchiveDialog.tsx` (new) + spec (2 tests) — confirm copy warns about subtrees.
- `screens/Page/PageHeader.tsx` — header `⋯` menu (Delete with same confirm rule) + archived banner with Restore.
  **Verification:** frontend 104/104 (14 P3.5-area: 12 sidebar incl. icon-change, 6 header incl. delete/banner/restore, 2 flow, 2 dialog); `pnpm typecheck` pass; `pnpm lint` 0 errors (pre-existing warnings only); `pnpm test` shared 16/16 + server 9/9; `pnpm build` pass; `pnpm --filter server test:e2e` 10/10 pass.
  **Decisions:** P3.5 row (shared flow, Toast-namespace import, menu-owned icons, confirm rule).
  **Follow-ups:** Phase 4 block menu (P4.1 handle + trigger).

### 2026-10-08 — agent — P0.2

**Goal:** Green baseline: root scripts, 4 known-bug fixes, verified typecheck/lint/test/build.
**Outcome:** done (with one environment-blocked item logged, not fixed).
**Changes:**

- `package.json` — added root `dev/build/typecheck/lint/test` (delegating via `pnpm -r --if-present`) + `db:generate`.
- `packages/server/package.json` — added `typecheck` (`tsc --noEmit`), split mutating `lint --fix` into `lint` (check) + `lint:fix`; added jest `moduleNameMapper ^src/`.
- `packages/frontend/package.json` — added `typecheck` (`tsc -b`).
- `frontend/src/services/api/page.ts` — `findOne` now hits `${API_ENDPOINT_URL}/${id}` (`…/pages/:id`).
- `frontend/src/constants/api.ts` — env-aware base URL (`VITE_API_URL` → `API_URL` → localhost fallback, trailing-slash normalized).
- `server/src/block/block.controller.ts` — `GET page/:pageId` declared before `GET :id`.
- `frontend/src/components/editor/Editor.tsx` — drag target line `deepskyblue` → `blue.9` token; typed `menuRef`; dropped unused `LexicalEditor` import.
- `docker-compose.override.yml` — `API_URL` → `VITE_API_URL: http://localhost:3000/`; `env_file` → `./packages/frontend/.env`.
- ~20 frontend files — removed unused imports/params (`noUnusedLocals`), typed `Link params`, `SelectRootProps<string, false>`; 6 server specs — mocked DI deps, fixed stale greeting assertion.
  **Verification:** `pnpm install` ok; `pnpm typecheck` pass (server+frontend); `pnpm lint` pass (0 errors, warnings logged); `pnpm test` 8/8 pass; `pnpm build` pass (server+frontend); `docker compose config` pass; `docker compose up -d` FAILED — host 5432 held by unrelated `social-media-queue-db-1`, cleaned up with `docker compose down`, logged under Verify Commands.
  **Decisions:** P0.2 rows in Decisions table (root script shape, lint split, jest mapper, spec mocks, frontend error sweep, compose `VITE_API_URL`).
  **Follow-ups:** P0.3 test scaffolding (vitest for `frontend`+`shared`); `SyncPlugin` rework in P1.4.

### 2026-10-08 — agent — P3.4

**Goal:** Page header with breadcrumbs, icon editing, debounced title.
**Outcome:** done.
**Changes:**

- `screens/Page/PageHeader.tsx` (new) + spec (4 tests, mocked hooks/router) — breadcrumbs, `EmojiPicker`-driven icon set/clear, debounced rename (empty reverts); `PageScreen` uses it instead of the placeholder.
- `EmojiPicker.tsx` — type-only epr imports so the lazy split is real (333 kB chunk, verified in build output).
  **Verification:** frontend 94/94 (incl. 4 new); `pnpm typecheck/lint/test/build` + e2e 10/10 green.
  **Decisions:** P3.4 row (debounce source, empty-revert, lazy fix).
  **Follow-ups:** P3.5 actions/archive UX (row/overflow menu, confirm, archived-open fallback, restore toast).

### 2026-10-08 — agent — P3.3

**Goal:** Sidebar tree with Notion behaviors + tests.
**Outcome:** done (visual hover/touch polish left to manual scripts).
**Changes:**

- `Sidebar/modules/SidebarPages.tsx` — rewritten: `usePageTree` roots, `PageTreeRow` recursion with per-row `usePageChildren` (lazy), icon↔chevron swap, indent, active highlight, row `+` + bottom New page (both navigate on create), localStorage expanded state, arrow-key nav.
- `Sidebar/modules/SidebarPages.spec.tsx` (new, 8 tests, mocked hooks + router) — render, no-toggle rule, expand/collapse + lazy fetch, persistence restore, child/root creation, auto-expand on create, keyboard, active highlight.
  **Verification:** frontend 90/90 (incl. 8 new); `pnpm typecheck/lint/test/build` + e2e 10/10 green. No new deps, no rebuild.
  **Decisions:** P3.3 row (CSS swap, touch query, keyboard scope, router mocks).
  **Follow-ups:** P3.4 page header (title/icon editing + breadcrumbs); P3.5 actions/archive UX.

### 2026-10-08 — agent — P3.2

**Goal:** PageIcon + EmojiPicker components with tests.
**Outcome:** done (sidebar/header consumption in P3.3/P3.4).
**Changes:**

- Deps: `emoji-picker-react` (+ `@testing-library/user-event` dev for interaction tests); images rebuilt.
- `components/page/PageIcon.tsx` (new) — iconType switch with exhaustive guard + fallback glyph; spec (2 tests).
- `components/page/EmojiPicker.tsx` (new) — controlled Base UI Popover, lazy picker (NATIVE style, auto theme, autofocus search), remove-icon action, token styling; spec with stubbed library (3 tests: open/select, remove, Escape).
- `ChildPageBlock` — renders through `PageIcon` (§3.2 single place).
- `hooks/usePages.spec.tsx` — icon + detail hook tests (mocked).
  **Verification:** frontend 82/82 (incl. 10 new); `pnpm typecheck/lint/test/build` + e2e 10/10 green; stack re-verified. Real-library search/categories + visual theming left as manual script.
  **Decisions:** P3.2 row (library choice, placement, default-export shape).
  **Follow-ups:** P3.3 sidebar tree (consumes tree/children hooks + PageIcon + EmojiPicker + create/archive mutations).

### 2026-10-08 — agent — P3.1

**Goal:** TanStack Query data layer with optimistic mutations + tests.
**Outcome:** done.
**Changes:**

- Deps: `@tanstack/react-query@5` (+ `@testing-library/react`, `jsdom` dev for hook tests); images rebuilt.
- `frontend/src/services/api/page.ts` — shared DTO types, `tree`/`children`/`archive`/`restore` endpoints; bus emission removed.
- `frontend/src/hooks/usePages.ts` (new) — tree/children(lazy)/detail hooks + 5 optimistic mutations (snapshot rollback, settle invalidation); cache keys documented in module docblock.
- `frontend/src/hooks/usePages.spec.tsx` (new, 5 tests, jsdom + mocked service) — tree load, lazy gating, rename optimistic + rollback, create temp→server settle, archive removal.
- `frontend/src/lib/queryClient.ts` (new) + `main.tsx` provider.
- `ChildPageBlock` — reads `usePageDetail` (bus retired, `pageEvents.ts` deleted).
  **Verification:** frontend 77/77 (incl. 5 hook tests); `pnpm typecheck/lint/test/build` + e2e 10/10 green; stack re-verified after rebuild.
  **Decisions:** P3.1 row (Query choice executed per D5, key design, bus retirement, test deps).
  **Follow-ups:** P3.2 `PageIcon` + `EmojiPicker` (needs emoji-picker dep — check options first).

### 2026-10-08 — agent — P2.7

**Goal:** All-type registration, registry-derived hydration, full conversion matrix, old-JSON check.
**Outcome:** done (all-types reload/reorder left as a manual script).
**Changes:**

- `HydratePlugin` — `KNOWN_LEXICAL_TYPES` derived from `BLOCK_TYPES` + kind→lexical composition (auto-extends with the registry).
- `block.spec.ts` — fixture block classes replaced by the 6 real node classes (43 conversion tests, all green incl. code pairs).
- `serialization.ts` — exported `BLOCK_TYPE_TO_LEXICAL` (needed by the derivation).
- Verified stored dev JSON matches current shape (no migration); Editor registration list reviewed complete.
  **Verification:** frontend 72/72; `pnpm typecheck/lint/test/build` + e2e 10/10 green.
  **Decisions:** P2.7 row (derivation, matrix, no-migration).
  **Follow-ups:** Phase 3 sidebar (needs P3.1 data layer first: TanStack Query per D5, replacing the page bus).

### 2026-10-08 — agent — P2.6

**Goal:** Child-page decorator block with live title/icon, navigation, sync wiring.
**Outcome:** done (component rendering + drag/nav/live behavior left as manual scripts).
**Changes:**

- `frontend/.../nodes/ChildPageNode.tsx` (new) — decorator (atomic, isolated, block-level), `childPageId` JSON, key-preserving clone, `decorate()` → `ChildPageBlock`, `$create/$is` helpers.
- `frontend/.../ChildPageBlock.tsx` (new) — icon + title `Link`, fetch-on-mount + bus re-fetch, loading fallback, Panda tokens.
- `frontend/.../services/api/pageEvents.ts` (new) — typed listener bus; emit on create/update/delete.
- `nodes/block.ts` — `convertBlock` rejects non-element targets (matches docs).
- `SyncPlugin` — sends top-level `childPageId` for `CHILD_PAGE` (P1.4 contract fulfilled).
- Wiring: node registered, serialization map + hydration allowlist extended (child type was missing from both).
- `nodes/ChildPageNode.spec.ts` (new, 5 tests) — atomicity flags, round-trip, corrupt import, maps, conversion refusal.
  **Verification:** frontend 45/45; `pnpm typecheck/lint/test/build` green. No new deps or manifest changes — dev images mount `src` live, so no rebuild needed.
  **Decisions:** P2.6 row (decorator auto-mount, bus interim, contract wiring).
  **Follow-ups:** P2.7 registration/hydration/sync for all types + full conversion matrix; manual decorator checks (nav, drag, live rename).

### 2026-10-08 — agent — P2.5

**Goal:** Code block with highlighting, fence creation, language persistence, tests.
**Outcome:** done (visual language picker deferred — see Decisions).
**Changes:**

- `frontend/.../nodes/CodeNode.ts` (new) — `CustomCodeNode` (language field, key-preserving clone, stamped JSON) + `codeNodeConfig` (`withKlass` set).
- `frontend/.../plugins/CodeHighlightPlugin.tsx` (new) — `registerCodeHighlighting` (Prism tokenize + Tab/Shift+Tab handlers).
- `frontend/.../nodes/CodeNode.spec.ts` (new, 7 tests) — replace, round-trip + language, ``` fence with language, setFormat noop, tokenizer normalization (bold→highlight, format 0), registry maps, real conversion.
- Wiring: nodes (custom + stock `CodeHighlightNode`, required for highlight leaves) + `CODE` transformer + `theme.code/codeHighlight` Panda tokens; serialization map + hydration allowlist.
- Deps: `@lexical/code@0.49.0` (verified working in browser + node; deprecated re-export reused, revisit on upgrade); images rebuilt.
  **Verification:** frontend 40/40; `pnpm typecheck/lint/test/build` + e2e 10/10 green; stack re-verified. Keystroke Tab/Enter + visual highlight left as manual scripts.
  **Decisions:** P2.5 row (package choice, selector deferral).
  **Follow-ups:** P2.6 ChildPageNode (decorator; `SyncPlugin` must send `childPageId`); P4.2 language selector + callout emoji picker UI.

### 2026-10-08 — agent — P2.4

**Goal:** Callout node with variants, toggle control, shortcut creation, tests.
**Outcome:** done.
**Changes:**

- `frontend/.../nodes/CalloutNode.ts` (new) — `CustomCalloutNode` (variant + emoji fields, key-preserving clone, stamped JSON, corrupt-data fallbacks), `CALLOUT_VARIANTS`/`nextCalloutVariant`/`isCalloutVariant`/`$createCalloutNode`, `CALLOUT_MARKDOWN` transformer (`> [!note|info|tip|warning|danger] `), icon toggle button in `createDOM` (contenteditable-free island).
- `frontend/.../plugins/CalloutTogglePlugin.tsx` (new) — `CLICK_COMMAND` handler cycling variants.
- `frontend/.../nodes/CalloutNode.spec.ts` (new, 6 tests) — all-variant round-trip, corrupt fallbacks, setter/cycle logic, shortcut creation per variant, registry maps, real conversion.
- Wiring: node registered (no replace config — nothing stock to replace), `CALLOUT_MARKDOWN` in `MarkdownPlugin`, serialization map + hydration allowlist extended.
  **Verification:** frontend 33/33; `pnpm typecheck/lint/test/build` + e2e 10/10 green. No new deps, no rebuild. DOM toggle behavior + light/dark visuals left as a manual script.
  **Decisions:** P2.4 row (direct classes, toggle scope, emoji deferral, note alias, TDZ).
  **Follow-ups:** P2.5 Code (needs `@lexical/code` dep — check installed tree first; language + highlight + Tab/Enter semantics).

### 2026-10-08 — agent — P2.3

**Goal:** Quote block with replace wiring, `> ` shortcut, styling, tests.
**Outcome:** done.
**Changes:**

- `frontend/.../nodes/QuoteNode.ts` (new) — `CustomQuoteNode` + `quoteNodeConfig` (single class, `withKlass` set so stock transforms/listeners inherit).
- `frontend/.../nodes/QuoteNode.spec.ts` (new, 5 tests) — replace, round-trip, `> ` transformer, registry maps, real paragraph→quote conversion.
- `MarkdownPlugin` — `QUOTE` joins `HEADING`; `theme.quote` Panda styling; quote registered in `Editor`, serialization map, hydration allowlist.
  **Verification:** frontend 27/27; `pnpm typecheck/lint/test/build` green. No new deps, no rebuild needed.
  **Decisions:** P2.3 row (single-class withKlass).
  **Follow-ups:** P2.4 Callout (custom ElementNode + variant control).

### 2026-10-08 — agent — P2.2

**Goal:** H1/H2 custom nodes with replace wiring, markdown shortcuts, styling, tests.
**Outcome:** done.
**Changes:**

- `frontend/.../nodes/HeadingNode.ts` (new) — `CustomHeading1Node/H2` (fixed tags, block IDs, stamped JSON, key-preserving `clone`) + single dispatching `headingNodeConfig` (h3+ → H2 downgrade).
- `frontend/.../nodes/HeadingNode.spec.ts` (new, 5 tests) — tag dispatch incl. downgrade, round-trip with tag/id/content, `# `/`## ` transformer creates our nodes, registry map coverage, real paragraph→heading conversion.
- `frontend/.../plugins/MarkdownPlugin.tsx` (new) — registers stock `HEADING` transformer only.
- `Editor.tsx` — registers nodes + config, `theme.heading` Panda classes (h1: size 7/bold, h2: size 6/semibold, heading font, gray.12), mounts `MarkdownPlugin`.
- `serialization.ts` — `custom-heading-1/2` → `HEADING_1/2`; `HydratePlugin` allowlist extended.
- Deps: `@lexical/markdown@0.49.0` (frontend); dev images rebuilt.
  **Verification:** frontend 22/22; `pnpm typecheck/lint/test/build` green; e2e 10/10 after rebuild; app serves 200. DB persistence via the shared sync path (JSON shape covered by P1.4 blocks e2e); live keystroke/visual check left as a manual script.
  **Decisions:** P2.2 rows (two-class design, markdown dep + local plugin, downgrade).
  **Follow-ups:** P2.3 Quote (same recipe + `> ` transformer).

### 2026-10-08 — agent — P2.1

**Goal:** Shared block-node helpers, `convertBlock`, ParagraphNode bug fixes, conversion tests.
**Outcome:** done.
**Changes:**

- `frontend/.../nodes/block.ts` (new) — identity helpers, `stampBlockJSON`, `exportChildrenJSON`, `convertBlock` (single-update, ID/position/content preserving, returns new key).
- `frontend/.../nodes/ParagraphNode.ts` — uses helpers; `exportBlock` recursion fixed (descend into children; old code re-entered the same node); `importJSON` left as-is (proven not-a-bug) with correcting comment.
- `frontend/.../plugins/SyncPlugin.tsx` — local `getBlockId` replaced by shared helper.
- `frontend/.../nodes/block.spec.ts` (new, 16 tests) — helper units, 9-pair conversion matrix (id/position/content/format + exactly-1-update), detached/root rejections, exportBlock round-trip with nested inline element + hydration restore.
  **Verification:** frontend 17/17 (incl. headless Lexical, no jsdom needed); `pnpm typecheck/lint/test/build` green. Test failures during dev caught real issues: fixture `clone()` must preserve `__key`, `convertBlock` must not nest updates, node construction needs editor context.
  **Decisions:** P2.1 rows (helper design, importJSON non-bug, matrix scope, no-history-dep proof).
  **Follow-ups:** P2.7 extends conversion tests to all real node pairs; P4 menu consumes `convertBlock` (top-level calls only).

### 2026-10-08 — agent — P1.4

**Goal:** Block sync lifecycle: registry validation, server-computed text, child_page archive/restore.
**Outcome:** done.
**Changes:**

- `server/block/block.service.ts` — all writes validate type-in-registry (400s), compute `searchableText` server-side, enforce the flat `childPageId` contract, archive-on-unlink / restore-on-link (reusing `PagesService`), 404 on missing rows (P2025 mapped).
- `server/block/block.controller.ts` — Unchecked DTOs, `GET :id` 404s, `@HttpCode(200)` on upsert.
- `server/block/blocks.e2e-spec.ts` — 4 tests: text per all 7 kinds, 4×400 rejections, remove→archive + re-add→restore (same + fresh id), retarget/unlink archiving, delete-404.
- `frontend` — `SyncPlugin` sends flat `pageId` (matches Unchecked contract).
- `server/package.json` jest block + `test/jest-e2e.json` — both use `test/ts-transformer.js`; e2e `--runInBand` (shared test DB).
  **Verification:** e2e 10/10 (incl. pre-existing pages suite); `pnpm typecheck/lint/test/build` green. Real bugs caught by tests: unique-link violation (fixed test design around auto-created links), upsert-201 vs helper-200 (explicit HttpCode), parallel-worker DB pollution (runInBand).
  **Decisions:** P1.4 rows (flat contract, lifecycle semantics, transformer unification).
  **Follow-ups:** P2.6 `SyncPlugin` must send top-level `childPageId` for child-page nodes (contract documented); archive/restore are sequential ops (validated first).

### 2026-10-08 — agent — P1.3

**Goal:** Pages API (tree/children/detail/create/update/archive/restore) + validation + integration tests.
**Outcome:** done.
**Changes:**

- `shared/pages.ts` — zod `CreatePageSchema`/`UpdatePageSchema` (strict, inferred DTOs), `toPageSummary`/`toPageIcon`, `resolvePageIcon` pair semantics; `pages.spec.ts` gains 4 resolve tests.
- `server/page/page.service.ts` — rewritten: tree/children (block-order-derived)/detail+breadcrumb/create (transactional child+block, server-minted keys)/update/archive-subtree/restore-subtree; old raw-Prisma CRUD removed.
- `server/page/page.controller.ts` — new routes (`tree` before `:id`), bodies validated, DELETE→archive, `POST :id/restore` (explicit 200).
- `server/page/validation.ts` — `parseOrThrow` (400 with per-field issues).
- `server/src/**/*.e2e-spec.ts` + `test/ts-transformer.js` + `test/jest-e2e.json` — e2e harness (notesdb_test, truncate, $disconnect) with 6 passing tests incl. P0.2 route-order proof; unit `$transaction` test.
- `frontend` — HydratePlugin unknown-type skip + prime-from-loaded; `findOne` typed to `{page, breadcrumb}`.
- Deps: zod (shared+server), `fractional-indexing` (server); dev images rebuilt.
  **Verification:** e2e 6/6 (create-root/child+block, rename/icon/breadcrumb, 9×400+5×404 cases, archive/restore subtree incl. idempotency); `pnpm typecheck/lint/test/build` all pass (unit 9, shared 16, frontend 1); live stack re-verified after rebuild.
  **Decisions:** P1.3 rows (zod placement, nullable position, restore semantics, transpile transformer, Hydrate coexistence).
  **Follow-ups:** P1.4 (child_page/archive lifecycle in block sync + `searchableText` writes + registry validation).

### 2026-10-08 — agent — P1.2

**Goal:** Shared registry, page DTOs, `extractPlainText` + tests, importable from both sides.
**Outcome:** done.
**Changes:**

- `shared/src/blocks.ts` — `BLOCK_TYPES` (7 v1 kinds per §3.3), `BlockKind`, `BLOCK_KIND_TO_BLOCK_TYPE` (exhaustive `satisfies`), `BLOCK_TYPE_TO_KIND` (partial; legacy dormant unmapped).
- `shared/src/text.ts` — `extractPlainText` (text nodes, linebreaks, block separators, inline link/autolink, JSON-string input, defensive empties).
- `shared/src/pages.ts` — `PageIcon`, `PageSummary`, `PageTreeNode`, `CreatePageDto`, `UpdatePageDto` (types-only; runtime validation in P1.3).
- `shared/package.json` — deep-subpath exports (`./blocks|./pages|./text`), `"type": "module"`, vitest + TS ~6.0.2 devDeps, `test` + `typecheck` scripts; new `shared/tsconfig.json` (strict, erasableSyntaxOnly).
- `shared/src/*.spec.ts` — 12 tests (registry shape/maps, extractor cases incl. link-nesting bug caught, DTO shapes); `types.ts`/`example.spec.ts` import suffixes fixed for nodenext ESM.
  **Verification:** shared vitest 12/12; `pnpm typecheck/lint/test/build` all pass; deep-path resolution proven in ts-jest (temp spec), vitest (temp spec), plain node host v24 + container v22 (temp scripts, all deleted); dev images rebuilt (manifest staleness lesson) and stack re-verified (`/pages` → 4 rows, route order correct in boot log).
  **Decisions:** P1.2 rows (deep-path convention, type:module, shared tsconfig, DTO deferral, inline-container rule).
  **Follow-ups:** P1.3 (Pages API + validation choice + `position` required/server-generated + integration tests); remember container rebuild after any `package.json`/dep change (only `src` is mounted).

### 2026-10-08 — agent — P1.1

**Goal:** Schema: hierarchy, icon, archive + `childPageId` + enum additions, migrated both ways.
**Outcome:** done.
**Changes:**

- `packages/server/prisma/schema.prisma` — `Page.parentId/parent(children)` self-relation + `@@index([parentId])`, `PageIconType{EMOJI}` + `iconType/iconValue?`, `archivedAt?` + index, `position?` (nullable interim), `childBlock?` back-relation; `Block.childPageId? @unique` + relation; `BlockType += HEADING_1/HEADING_2/CODE/CHILD_PAGE`; `///` comments capture the §3.1 ordering rule.
- `packages/server/prisma/migrations/20261008010701_page_hierarchy/migration.sql` — canonical `migrate diff` SQL + hand-added `position` backfill (`LPAD(row_number,8)` in `createdAt` order; sorts before future `a0…` keys).
- `packages/server/prisma.config.ts` (+`.env`/`.env.example`, gitignored actual) — `shadowDatabaseUrl` for migrate tooling.
- `packages/frontend/src/components/editor/serialization.ts` — map extended for new enum values.
- `shared/src/generated/prisma` — client regenerated.
  **Verification:** `migrate deploy` on live DB (4 existing rows → positions `00000001–04`, FKs/indexes/enum values confirmed via psql); fresh `notesdb_fresh` → all 3 migrations apply, then dropped; `pnpm typecheck/lint/test/build` all pass.
  **Decisions:** P1.1 rows (nullable-position interim, enum naming, D4 no-`text`-column, shadow DB, serialization placeholders).
  **Follow-ups:** P1.3 makes `position` required + server-generated; P1.2 adds `extractPlainText` writing to `searchableText`.

### 2026-10-08 — agent — P0.3

**Goal:** Test scaffolding: Vitest for `frontend`+`shared`, one trivial test per package, runnable from root.
**Outcome:** done.
**Changes:**

- `packages/frontend/package.json`, `packages/shared/package.json` — `vitest@^5.0.3` devDep + `test: vitest run` (lockfile updated).
- `packages/frontend/src/constants/api.spec.ts` — asserts `API_BASE_URL` is an http(s) URL with exactly one trailing slash.
- `packages/shared/src/example.spec.ts` — smoke test resolving the shared `Post` type.
  **Verification:** `pnpm test` → shared 1/1, frontend 1/1, server 8/8 (all from root); `pnpm typecheck`, `pnpm lint` (0 errors, same pre-existing warnings), `pnpm build` all pass.
  **Decisions:** P0.3 row (vitest 5 compat, no config/Testing Library yet).
  **Follow-ups:** Phase 0 complete — next is P1.1 schema migration (live DB on host 7100 available; volume has pre-existing Aug data, so verify migration on existing data + test fresh-DB path).

### 2026-10-08 — agent — P0.2 port remap + live boot

**Goal:** Remap postgres host port to 7100 per user; verify `docker compose up -d` end to end.
**Outcome:** done.
**Changes:**

- `docker-compose.yml` — `postgres` ports `"5432:5432"` → `"7100:5432"` (container side unchanged).
- `packages/server/.env` (gitignored, not committed) + `.env.example` — host `DATABASE_URL` now `localhost:7100`.
  **Verification:** `docker compose up -d` → all 3 containers `Started`, postgres `Healthy`; `GET localhost:3000/` → greeting; `GET localhost:3000/pages` → 4 rows (pre-existing Aug data — proves server↔DB wiring); `GET localhost:1338/` → 200. Stack left running.
  **Decisions:** port-remap row in Decisions table.
  **Follow-ups:** none — P0.2 fully green including live boot.

### 2026-10-08 — agent — P0.1

**Goal:** Repo audit (read-only) + D1–D5 decisions.
**Outcome:** done.
**Changes:**

- `PROGRESS.md` — filled Repo Notes (packages, scripts, Postgres provider, schema location/models, Lexical 0.49.0 + plugin list, ParagraphNode ID/bugs, sync debounce/diff, hydration, fractional-indexing direct import, Panda preset/tokens, TanStack Router routes, fetch+jotai-unused, Jest-only-server test setup, Docker services + `packages/app/.env` bug); recorded D1–D5 (D1 keep-Folder-unused, D2 keep-parentId-flat, D3 additive enum migration, D4 keep `searchableText`, D5 adopt TanStack Query). No source files changed (`git status` → only `M PROGRESS.md`).
  **Verification:** `git status --short` → `M PROGRESS.md` only; re-read task Done-when (notes concrete, D1–D5 recorded, zero src changes) — all true.
  **Decisions:** D1–D5 rows above; no PLAN.md edit proposed.
  **Follow-ups:** P0.2: add root `dev/build/typecheck/lint/test` scripts, fix/log the 4 known bugs (findOne URL, API_BASE_URL env, block route order, deepskyblue token), document `pnpm db:generate`, record real verify commands; confirm whether `SyncPlugin` dirty-text upsert path is dead (noted in Repo Notes).

---

## Notes for next session

_The agent overwrites this section at the end of each session. Be specific: what to do first, gotchas, uncommitted work, failing tests._

- Start with **P7.2 Performance** — large page (≈1000 blocks) stays responsive: measure hydrate + edit flush cost headlessly, confirm sync debounce/batching (600ms + per-flush upserts), audit sidebar refetch behavior (mutations invalidate `["pages"]` — check for whole-tree refetch storms; scope query keys if needed).
- Gotchas: measurement-first, no speculative optimization; jsdom/headless timings are relative; dev stack running.
- Working tree has uncommitted P7.1 work — commit `test: fill hydration, sync, search, nesting gaps (P7.1)` (never push).
