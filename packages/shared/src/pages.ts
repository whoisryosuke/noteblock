import type {
  Page,
  PageIconType,
} from "./generated/prisma/index.js";

/** Renderable icon: absent (`null`) → fallback glyph via the `PageIcon` UI. */
export type PageIcon = {
  type: PageIconType;
  value: string;
} | null;

/**
 * Slim page shape for sidebar tree, search results, breadcrumbs, and
 * `ChildPageNode` props. Derived from `Page`, not a replacement.
 */
export type PageSummary = Pick<
  Page,
  "id" | "title" | "parentId" | "position" | "archivedAt" | "updatedAt"
> & {
  icon: PageIcon;
};

/** `PageSummary` plus tree affordances for the sidebar (P3.1/P3.3). */
export type PageTreeNode = PageSummary & {
  /** True when the page has (non-archived) children; controls the toggle. */
  hasChildren: boolean;
  /** Lazily loaded children; absent until expanded. */
  children?: PageTreeNode[];
};

/**
 * DTO types for the Pages API (P1.3). Runtime validation lands with the
 * endpoints (P1.3 decides the validator); these types keep client and
 * server signatures in sync.
 */
export type CreatePageDto = {
  title: string;
  /** Set → creates the page AND its `child_page` block transactionally. */
  parentId?: string | null;
  iconType?: PageIconType | null;
  iconValue?: string | null;
};

export type UpdatePageDto = {
  title?: string;
  /** `null` clears the icon. */
  iconType?: PageIconType | null;
  /** `null` clears the icon. */
  iconValue?: string | null;
};
