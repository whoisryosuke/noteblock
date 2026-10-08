import { describe, expect, it } from "vitest";
import { resolvePageIcon } from "./pages.js";
import type {
  CreatePageDto,
  PageSummary,
  PageTreeNode,
  UpdatePageDto,
} from "./pages.js";

describe("page DTO shapes", () => {
  it("builds tree nodes from summaries", () => {
    const summary: PageSummary = {
      id: "p1",
      title: "Parent",
      parentId: null,
      position: "a0",
      archivedAt: null,
      updatedAt: new Date("2026-10-08T00:00:00.000Z"),
      icon: { type: "EMOJI", value: "📝" },
    };
    const node: PageTreeNode = { ...summary, hasChildren: true };
    expect(node.hasChildren).toBe(true);
    expect(node.icon?.value).toBe("📝");

    const create: CreatePageDto = { title: "Child", parentId: "p1" };
    const update: UpdatePageDto = { iconType: null, iconValue: null };
    expect(create.parentId).toBe("p1");
    expect(update.iconValue).toBeNull();
  });
});

describe("resolvePageIcon", () => {
  it("keeps the current icon when nothing is provided", () => {
    const current = { type: "EMOJI", value: "📝" } as const;
    expect(resolvePageIcon({}, current)).toEqual(current);
    expect(resolvePageIcon({}, null)).toBeNull();
  });

  it("sets pairs and defaults the type to EMOJI", () => {
    expect(
      resolvePageIcon({ iconType: "EMOJI", iconValue: "🎉" }, null),
    ).toEqual({ type: "EMOJI", value: "🎉" });
    expect(resolvePageIcon({ iconValue: "🎉" }, null)).toEqual({
      type: "EMOJI",
      value: "🎉",
    });
  });

  it("clears on explicit null and rejects half-clears", () => {
    const current = { type: "EMOJI", value: "📝" } as const;
    expect(
      resolvePageIcon({ iconType: null, iconValue: null }, current),
    ).toBeNull();
    expect(resolvePageIcon({ iconType: null }, current)).toBeNull();
    expect(
      resolvePageIcon({ iconType: null, iconValue: "🎉" }, current),
    ).toEqual({
      error: "iconType must be cleared together with iconValue",
    });
    expect(
      resolvePageIcon({ iconType: "EMOJI", iconValue: null }, current),
    ).toEqual({
      error: "iconValue must be cleared together with iconType",
    });
  });

  it("rejects a type without a value when there is no current icon", () => {
    expect(resolvePageIcon({ iconType: "EMOJI" }, null)).toEqual({
      error: "iconValue is required when setting iconType",
    });
    expect(
      resolvePageIcon(
        { iconType: "EMOJI" },
        { type: "EMOJI", value: "📝" },
      ),
    ).toEqual({ type: "EMOJI", value: "📝" });
  });
});
