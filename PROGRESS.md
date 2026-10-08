# PROGRESS.md

> State tracker for `PLAN.md`. **Source of truth for what is done.**
> Agents: read this at the start of every session; update it before you stop.
> Humans: edit freely — the agent will respect `Blocked`/`Notes for next session`.

**Last updated:** _YYYY-MM-DD by <agent|human>_
**Current phase:** Phase 0 — Audit & baseline
**Current task:** P0.1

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

- [ ] **P0.1** Repo audit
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

_Filled in during P0.1. Concrete paths and facts only — no speculation._

| Topic                                               | Finding |
| --------------------------------------------------- | ------- |
| Package names / paths                               |         |
| Root scripts                                        |         |
| DB provider                                         |         |
| Prisma schema location                              |         |
| Key models (Page, Block, …)                         |         |
| Lexical version                                     |         |
| Lexical plugins in use                              |         |
| `ParagraphNode` location & how block ID is assigned |         |
| Block sync trigger (debounce? diff? per-block?)     |         |
| Hydration path                                      |         |
| Fractional indexing helper location                 |         |
| Panda preset location & token names                 |         |
| Router / route files                                |         |
| Data fetching library                               |         |
| Test runners                                        |         |
| Docker services                                     |         |

---

## Decisions

_Append-only. Record anything that deviates from, or fills a gap in, PLAN.md._

| Date         | Task   | Decision                                 | Reason                           |
| ------------ | ------ | ---------------------------------------- | -------------------------------- |
| _YYYY-MM-DD_ | _P0.1_ | _example: Using Postgres FTS as planned_ | _DB provider confirmed Postgres_ |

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

_(none yet)_

---

## Notes for next session

_The agent overwrites this section at the end of each session. Be specific: what to do first, gotchas, uncommitted work, failing tests._

- Start with **P0.1**. Nothing has been changed yet.
