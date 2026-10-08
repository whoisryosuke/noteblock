import { describe, expect, it } from "vitest";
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
