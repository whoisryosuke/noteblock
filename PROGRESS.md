# PROGRESS.md

> State tracker for `PLAN.md`. **Source of truth for what is done.**
> Agents: read this at the start of every session; update it before you stop.
> Humans: edit freely — the agent will respect `Blocked`/`Notes for next session`.

**Last updated:** _2026-10-08 by agent (P0.1 done)_
**Current phase:** Phase 0 — Audit & baseline
**Current task:** P0.2 (next)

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

_Filled in during P0.2. The agent runs these before marking any task done._

```bash
# install
pnpm install
# typecheck
# lint
# test
# build
# dev environment
# docker compose up -d
```

Known pre-existing failures (do not fix unless a task requires it):

- _none recorded_

---

## Task checklist

### Phase 0 — Audit & baseline

- [x] **P0.1** Repo audit
- [ ] **P0.2** Green baseline
- [ ] **P0.3** Test scaffolding

### Phase 1 — Data model & page hierarchy

- [ ] **P1.1** Schema: hierarchy, icon, archive
- [ ] **P1.2** Shared types & block registry
- [ ] **P1.3** Pages API
- [ ] **P1.4** Block persistence handles `child_page` and archiving

### Phase 2 — Block nodes

- [ ] **P2.1** Node base & ID preservation utility
- [ ] **P2.2** `HeadingNode` (H1, H2)
- [ ] **P2.3** `QuoteNode`
- [ ] **P2.4** `CalloutNode`
- [ ] **P2.5** `CodeNode`
- [ ] **P2.6** `ChildPageNode`
- [ ] **P2.7** Registration, hydration & sync for all types

### Phase 3 — Sidebar & page hierarchy UI

- [ ] **P3.1** Page tree data layer
- [ ] **P3.2** `PageIcon` & `EmojiPicker`
- [ ] **P3.3** Sidebar tree
- [ ] **P3.4** Page header
- [ ] **P3.5** Page actions & archive UX

### Phase 4 — Block menu

- [ ] **P4.1** Block handle & menu trigger
- [ ] **P4.2** Menu content
- [ ] **P4.3** Slash command _(stretch)_

### Phase 5 — Search

- [ ] **P5.1** Search index migration
- [ ] **P5.2** Search endpoint
- [ ] **P5.3** Search modal

### Phase 6 — PWA & mobile

- [ ] **P6.1** PWA shell
- [ ] **P6.2** Responsive layout
- [ ] **P6.3** Touch ergonomics

### Phase 7 — Hardening & release prep

- [ ] **P7.1** Test pass
- [ ] **P7.2** Performance
- [ ] **P7.3** Accessibility & polish
- [ ] **P7.4** Docs

---

## Repo Notes

_Concrete paths and facts only — no speculation. Audited 2026-10-08._

| Topic                                               | Finding |
| --------------------------------------------------- | ------- |
| Package names / paths                               | Root `your-app-monorepo` (private). Workspaces `packages/*` only (`pnpm-workspace.yaml` lists `apps/*` too but no `apps/` dir exists): `server` (`packages/server`), `frontend` (`packages/frontend`), `shared` (`packages/shared`), `design` (`packages/design`). |
| Root scripts                                        | `package.json` has only `start:design` (`pnpm --filter design watch`), `start:server` (`pnpm --filter server start`), `start:app` (`pnpm --filter frontend dev`). No root `dev/build/typecheck/lint/test` — P0.2 must add them. |
| DB provider                                         | **Postgres.** `datasource db { provider = "postgresql" }` (`packages/server/prisma/schema.prisma:7-9`); `docker-compose.yml` runs `postgres:16` (`notesdb`, user/pass `app`). `PrismaService` uses `@prisma/adapter-pg` with `DATABASE_URL` (`packages/server/src/prisma/prisma.service.ts`). So PLAN §3.6 Postgres FTS plan stands. |
| Prisma schema location                              | `packages/server/prisma/schema.prisma`; config `packages/server/prisma.config.ts`; migrations in `packages/server/prisma/migrations/` (`20260817210731_init`, `20260817213504_optional_folder`). Generated client output to `packages/shared/src/generated/prisma` (checked in). |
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
| Test runners                                        | `server`: Jest 30 (`package.json:65-81`, `rootDir: src`, `testRegex: .*\.spec\.ts$`, specs for app/page/block/folder/prisma) + `test/jest-e2e.json` supertest e2e. `frontend`/`shared`/`design`: **no test runner** (no vitest/jest, no `*.spec/test.ts` files). `frontend` lint is `oxlint` (`.oxlintrc.json`); `server` is eslint+prettier. |
| Docker services                                     | `docker-compose.yml`: `postgres:16` (5432), `server` (Dockerfile target `server`, 3000), `app` (Dockerfile target `app`, `serve -s dist`, 5173→1338 host). `docker-compose.override.yml` (dev): server target `dev` + mounts `server/src,shared/src`; app target `dev` (`pnpm --filter frontend dev --host`, 1338), `API_URL=http://server:3000/`, mounts `frontend/src,public,shared/src,design/src`; **bug:** `env_file: ./packages/app/.env` (no `packages/app` exists; `required:false` so non-fatal). No Dockerfiles at repo root; per-package Dockerfiles (`packages/{server,frontend}/Dockerfile`). |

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

---

## Manual test scripts

_Add as features land. Used for P6.3 and P7.\*._

- [ ] _Create nested page 3 levels deep → appears in sidebar, breadcrumbs, and parent document_
- [ ] _Change page icon → updates sidebar, header, child-page block_
- [ ] _Convert paragraph → each block type → undo → content intact_
- [ ] _Search by title and by body text → navigate to result_
- [ ] _Install PWA; open offline_
- [ ] _360px width: drawer sidebar, block menu via touch_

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

- Start with **P0.2 Green baseline**: `pnpm install`, then typecheck/lint/test/build per package; boot `docker compose up -d`.
- P0.2 must: add root `dev`, `build`, `typecheck`, `lint`, `test` scripts delegating to workspaces; fix or log-as-blocker the 4 known bugs (`services/api/page.ts:32` findOne URL, `constants/api.ts:1` API_BASE_URL env, `block.controller.ts:24-53` route order, `Editor.tsx:32` deepskyblue token); document `pnpm db:generate` (output `shared/src/generated/prisma`) in Verify Commands and write the exact working verify sequence there.
- Gotchas: `pnpm-workspace.yaml` lists `apps/*` but no `apps/` dir; `docker-compose.override.yml:33` references non-existent `./packages/app/.env` (non-fatal, `required:false`); frontend `prepare: panda codegen`; server `postinstall: prisma generate`; `SyncPlugin` has `console.log` noise and a suspect dead dirty-text upsert path — don't fix in P0.2 unless it blocks the baseline.
- Working tree has uncommitted `PROGRESS.md` (P0.1) — commit with `docs(progress): complete repo audit (P0.1)` if desired. Do NOT push.
