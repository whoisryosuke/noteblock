import type {
  Page,
  PageIconType,
} from "./generated/prisma/index.js";
import { z } from "zod";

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
const titleSchema = z
  .string()
  .trim()
  .min(1, "Title must not be empty")
  .max(500, "Title must be at most 500 characters");

/** `PageIconType` has only `EMOJI` in v1; extend alongside the Prisma enum. */
const iconTypeSchema = z.literal("EMOJI");

const iconValueSchema = z
  .string()
  .min(1, "Icon must not be empty")
  .max(64, "Icon must be at most 64 characters");

/** POST /pages body. Unknown keys are rejected (strict). */
export const CreatePageSchema = z.strictObject({
  title: titleSchema,
  /** Set → creates the page AND its `child_page` block transactionally. */
  parentId: z.uuid("parentId must be a UUID").nullish(),
  iconType: iconTypeSchema.nullish(),
  iconValue: iconValueSchema.nullish(),
  /** Explicit fractional-index key for top-level pages; minted if absent. */
  position: z.string().min(1).nullish(),
  /** Sibling block id in the parent after which to insert the child block. */
  afterBlockId: z.string().min(1).nullish(),
});

export type CreatePageDto = z.infer<typeof CreatePageSchema>;

/** PATCH /pages/:id body. At least one key; unknown keys rejected. */
export const UpdatePageSchema = z
  .strictObject({
    title: titleSchema.optional(),
    /** `null` clears the icon (must clear value too — see resolvePageIcon). */
    iconType: iconTypeSchema.nullish(),
    /** `null` clears the icon (must clear type too — see resolvePageIcon). */
    iconValue: iconValueSchema.nullish(),
  })
  .refine((data) => Object.keys(data).length > 0, "Nothing to update");

export type UpdatePageDto = z.infer<typeof UpdatePageSchema>;

/** Normalize stored icon columns to a renderable icon (or lack thereof). */
export function toPageIcon(page: Pick<Page, "iconType" | "iconValue">): PageIcon {
  if (page.iconType !== null && page.iconValue !== null) {
    return { type: page.iconType, value: page.iconValue };
  }
  return null;
}

/** Normalize a page row to its API shape. */
export function toPageSummary(page: Page): PageSummary {
  return {
    id: page.id,
    title: page.title,
    parentId: page.parentId,
    position: page.position,
    archivedAt: page.archivedAt,
    updatedAt: page.updatedAt,
    icon: toPageIcon(page),
  };
}

export type IconInput = {
  iconType?: PageIconType | null;
  iconValue?: string | null;
};

/**
 * Resolve icon input against the current icon.
 * Rules: absent fields → keep (create: none); any explicit `null` clears
 * both (the other must not be set); a value without a type defaults to
 * `EMOJI`; a type without a value (and no current value) is rejected.
 */
export function resolvePageIcon(
  input: IconInput,
  current: PageIcon,
): PageIcon | { error: string } {
  const { iconType, iconValue } = input;
  if (iconType === null || iconValue === null) {
    if (iconType != null) {
      return { error: "iconValue must be cleared together with iconType" };
    }
    if (iconValue != null) {
      return { error: "iconType must be cleared together with iconValue" };
    }
    return null;
  }
  if (iconValue === undefined) {
    if (iconType === undefined) return current;
    if (current === null) {
      return { error: "iconValue is required when setting iconType" };
    }
    return { type: iconType, value: current.value };
  }
  return { type: iconType ?? "EMOJI", value: iconValue };
}
