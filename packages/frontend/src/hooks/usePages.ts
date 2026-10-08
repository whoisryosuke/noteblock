import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
  type QueryKey,
} from "@tanstack/react-query";
import type {
  CreatePageDto,
  PageIcon,
  PageSummary,
  PageTreeNode,
} from "shared/pages";
import { pagesService } from "../services/api/page";

/**
 * Page-tree cache keys (single place of truth — invalidate via these):
 * - `["pages", "tree"]` — top-level visible pages (`usePageTree`)
 * - `["pages", "children", parentId]` — ordered visible children, loaded
 *   lazily per expanded node (`usePageChildren`)
 * - `["pages", "detail", id]` — page + breadcrumb (`usePageDetail`,
 *   consumed by the page header and by editor `ChildPageBlock`s so
 *   sidebar mutations update embedded cards instantly)
 *
 * Mutations below keep every cached shape in sync optimistically and
 * invalidate `["pages"]` on settle, so the sidebar, header, editor cards,
 * and search share one consistent view.
 */

type DetailData = { page: PageSummary; breadcrumb: PageSummary[] };

function patchNode<T extends PageSummary>(
  node: T,
  id: string,
  patch: Partial<PageSummary>,
): T {
  return node.id === id ? { ...node, ...patch } : node;
}

/**
 * Apply `patch` to every cached page with `id`. The query key (not the
 * data shape) decides how: `detail` queries hold `{page, breadcrumb}`,
 * everything else under `["pages"]` holds node arrays.
 */
function updateCachedPages(
  queryClient: QueryClient,
  id: string,
  patch: Partial<PageSummary>,
): void {
  const entries =
    queryClient.getQueriesData<PageTreeNode[] | DetailData>({
      queryKey: ["pages"],
    });
  for (const [key, data] of entries) {
    if (key[1] === "detail" && data && typeof data === "object" && "page" in data) {
      const detail = data as DetailData;
      queryClient.setQueryData(key, {
        page: patchNode(detail.page, id, patch),
        breadcrumb: detail.breadcrumb.map((page) =>
          patchNode(page, id, patch),
        ),
      });
    } else if (Array.isArray(data)) {
      queryClient.setQueryData(
        key,
        data.map((node) => patchNode(node, id, patch)),
      );
    }
  }
}

function removeCachedPage(queryClient: QueryClient, id: string): void {
  const entries =
    queryClient.getQueriesData<PageTreeNode[] | DetailData>({
      queryKey: ["pages"],
    });
  for (const [key, data] of entries) {
    if (key[1] === "detail" && isDetailData(data)) {
      if (data.page.id === id) {
        queryClient.setQueryData(key, {
          ...data,
          page: { ...data.page, archivedAt: new Date() },
        });
      }
    } else if (isTreeData(data)) {
      queryClient.setQueryData(
        key,
        data.filter((node) => node.id !== id),
      );
    }
  }
}

function isTreeData(data: unknown): data is PageTreeNode[] {
  return Array.isArray(data);
}

function isDetailData(data: unknown): data is DetailData {
  return (
    typeof data === "object" &&
    data !== null &&
    "page" in data &&
    "breadcrumb" in data
  );
}

type Snapshot = Array<readonly [QueryKey, unknown]>;

function snapshotPages(queryClient: QueryClient): Snapshot {
  return queryClient.getQueriesData({ queryKey: ["pages"] });
}

function restoreSnapshot(
  queryClient: QueryClient,
  snapshot: Snapshot | undefined,
): void {
  if (!snapshot) return;
  for (const [key, data] of snapshot) {
    queryClient.setQueryData(key, data);
  }
}

export function usePageTree() {
  return useQuery({
    queryKey: ["pages", "tree"],
    queryFn: () => pagesService.tree(),
  });
}

export function usePageChildren(
  parentId: string | null | undefined,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: ["pages", "children", parentId ?? ""],
    queryFn: () => pagesService.children(parentId as string),
    enabled: (options?.enabled ?? true) && parentId != null,
  });
}

export function usePageDetail(id: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ["pages", "detail", id],
    queryFn: () => pagesService.findOne(id),
    enabled: options?.enabled ?? true,
  });
}

export function useCreatePage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePageDto) => pagesService.create(input),
    onMutate: (input) => {
      const snapshot = snapshotPages(queryClient);
      const optimistic: PageTreeNode = {
        id: `temp-${Date.now()}`,
        title: input.title,
        parentId: input.parentId ?? null,
        position: input.position ?? null,
        archivedAt: null,
        updatedAt: new Date(),
        icon:
          input.iconType && input.iconValue
            ? { type: input.iconType, value: input.iconValue }
            : null,
        hasChildren: false,
      };
      if (input.parentId) {
        queryClient.setQueryData<PageTreeNode[]>(
          ["pages", "children", input.parentId],
          (old = []) => [...old, optimistic],
        );
        queryClient.setQueryData<PageTreeNode[]>(
          ["pages", "tree"],
          (old) =>
            old?.map((node) =>
              node.id === input.parentId
                ? { ...node, hasChildren: true }
                : node,
            ),
        );
      } else {
        queryClient.setQueryData<PageTreeNode[]>(
          ["pages", "tree"],
          (old = []) => [...old, optimistic],
        );
      }
      return { snapshot };
    },
    onError: (_error, _input, context) =>
      restoreSnapshot(queryClient, context?.snapshot),
    onSettled: (created) => {
      queryClient.invalidateQueries({ queryKey: ["pages"] });
      if (created?.parentId) {
        queryClient.invalidateQueries({
          queryKey: ["pages", "children", created.parentId],
        });
      }
    },
  });
}

export function useRenamePage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, title }: { id: string; title: string }) =>
      pagesService.update(id, { title }),
    onMutate: (input) => {
      const snapshot = snapshotPages(queryClient);
      updateCachedPages(queryClient, input.id, { title: input.title });
      return { snapshot };
    },
    onError: (_error, _input, context) =>
      restoreSnapshot(queryClient, context?.snapshot),
    onSettled: (_updated, _error, input) => {
      queryClient.invalidateQueries({ queryKey: ["pages"] });
      queryClient.invalidateQueries({
        queryKey: ["pages", "detail", input.id],
      });
    },
  });
}

export function usePageIcon() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, icon }: { id: string; icon: PageIcon }) =>
      pagesService.update(
        id,
        icon
          ? { iconType: icon.type, iconValue: icon.value }
          : { iconType: null, iconValue: null },
      ),
    onMutate: (input) => {
      const snapshot = snapshotPages(queryClient);
      updateCachedPages(queryClient, input.id, { icon: input.icon });
      return { snapshot };
    },
    onError: (_error, _input, context) =>
      restoreSnapshot(queryClient, context?.snapshot),
    onSettled: (_updated, _error, input) => {
      queryClient.invalidateQueries({ queryKey: ["pages"] });
      queryClient.invalidateQueries({
        queryKey: ["pages", "detail", input.id],
      });
    },
  });
}

export function useArchivePage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => pagesService.archive(id),
    onMutate: (id) => {
      const snapshot = snapshotPages(queryClient);
      removeCachedPage(queryClient, id);
      return { snapshot };
    },
    onError: (_error, _input, context) =>
      restoreSnapshot(queryClient, context?.snapshot),
    onSettled: (_updated, _error, id) => {
      queryClient.invalidateQueries({ queryKey: ["pages"] });
      queryClient.invalidateQueries({ queryKey: ["pages", "detail", id] });
    },
  });
}

export function useRestorePage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => pagesService.restore(id),
    onMutate: (id) => {
      const snapshot = snapshotPages(queryClient);
      updateCachedPages(queryClient, id, { archivedAt: null });
      return { snapshot };
    },
    onError: (_error, _input, context) =>
      restoreSnapshot(queryClient, context?.snapshot),
    onSettled: (_updated, _error, id) => {
      queryClient.invalidateQueries({ queryKey: ["pages"] });
      queryClient.invalidateQueries({ queryKey: ["pages", "detail", id] });
    },
  });
}
