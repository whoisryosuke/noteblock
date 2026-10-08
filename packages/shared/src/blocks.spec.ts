import { describe, expect, it } from "vitest";
import {
  BLOCK_KIND_TO_BLOCK_TYPE,
  BLOCK_TYPES,
  BLOCK_TYPE_TO_KIND,
  type BlockKind,
} from "./blocks.js";

describe("BLOCK_TYPES registry", () => {
  it("contains exactly the v1 kinds", () => {
    expect(Object.keys(BLOCK_TYPES).sort()).toEqual(
      [
        "callout",
        "child_page",
        "code",
        "heading1",
        "heading2",
        "paragraph",
        "quote",
      ].sort(),
    );
  });

  it("gives every entry a label, keywords, and markdown slot", () => {
    const kinds = Object.keys(BLOCK_TYPES) as BlockKind[];
    for (const kind of kinds) {
      const entry = BLOCK_TYPES[kind];
      expect(typeof entry.label).toBe("string");
      expect(entry.label.length).toBeGreaterThan(0);
      expect(Array.isArray(entry.keywords)).toBe(true);
      expect(entry.keywords.length).toBeGreaterThan(0);
      expect(entry.markdown === null || typeof entry.markdown === "string").toBe(
        true,
      );
    }
  });

  it("maps every kind to a Prisma BlockType and back", () => {
    const kinds = Object.keys(BLOCK_TYPES) as BlockKind[];
    expect(Object.keys(BLOCK_KIND_TO_BLOCK_TYPE).sort()).toEqual(kinds.sort());
    for (const kind of kinds) {
      const blockType = BLOCK_KIND_TO_BLOCK_TYPE[kind];
      expect(BLOCK_TYPE_TO_KIND[blockType]).toBe(kind);
    }
  });

  it("leaves dormant legacy BlockTypes unmapped", () => {
    for (const legacy of ["LIST", "TODO", "IMAGE", "VIDEO", "BOOKMARK"] as const) {
      expect(
        (BLOCK_TYPE_TO_KIND as Partial<Record<string, BlockKind>>)[legacy],
      ).toBeUndefined();
    }
  });
});
