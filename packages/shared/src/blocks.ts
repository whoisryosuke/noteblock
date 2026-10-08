import type { BlockType } from "./generated/prisma/index.js";

/**
 * Single source of truth for v1 block types (PLAN §3.3, D3).
 * Consumed by: Lexical node registration, the block menu ("Turn into"),
 * server DTO validation, and search text extraction.
 *
 * `BlockKind` (this registry) is intentionally distinct from the Prisma
 * `BlockType` enum: the enum retains dormant legacy values
 * (`LIST`, `TODO`, `IMAGE`, `VIDEO`, `BOOKMARK`) that have no registry entry.
 * Adding a block type = one entry here + one node file.
 */
export const BLOCK_TYPES = {
  paragraph: {
    label: "Text",
    keywords: ["text", "plain", "p"],
    markdown: null,
  },
  heading1: {
    label: "Heading 1",
    keywords: ["h1", "title", "heading"],
    markdown: "# ",
  },
  heading2: {
    label: "Heading 2",
    keywords: ["h2", "subtitle", "heading"],
    markdown: "## ",
  },
  callout: {
    label: "Callout",
    keywords: ["aside", "note", "info", "tip"],
    markdown: "> [!note] ",
  },
  quote: {
    label: "Quote",
    keywords: ["blockquote", "cite"],
    markdown: "> ",
  },
  code: {
    label: "Code",
    keywords: ["snippet", "pre", "```"],
    markdown: "```",
  },
  child_page: {
    label: "Page",
    keywords: ["page", "subpage", "nested"],
    markdown: null,
  },
} as const;

export type BlockKind = keyof typeof BLOCK_TYPES;

/** v1 registry kind → Prisma enum value. Covers every `BlockKind`. */
export const BLOCK_KIND_TO_BLOCK_TYPE = {
  paragraph: "PARAGRAPH",
  heading1: "HEADING_1",
  heading2: "HEADING_2",
  callout: "CALLOUT",
  quote: "QUOTE",
  code: "CODE",
  child_page: "CHILD_PAGE",
} as const satisfies Record<BlockKind, BlockType>;

/**
 * Prisma enum value → v1 registry kind. Partial by design: dormant legacy
 * values (`LIST`, `TODO`, `IMAGE`, `VIDEO`, `BOOKMARK`) map to nothing.
 */
export const BLOCK_TYPE_TO_KIND = {
  PARAGRAPH: "paragraph",
  HEADING_1: "heading1",
  HEADING_2: "heading2",
  CALLOUT: "callout",
  QUOTE: "quote",
  CODE: "code",
  CHILD_PAGE: "child_page",
} as const satisfies Partial<Record<BlockType, BlockKind>>;
