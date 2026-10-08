// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { PageSummary, PageTreeNode } from "shared/pages";
import { pagesService } from "../services/api/page";
import {
  useArchivePage,
  useCreatePage,
  usePageChildren,
  usePageTree,
  useRenamePage,
} from "./usePages";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

vi.mock("../services/api/page", () => ({
  pagesService: {
    tree: vi.fn(),
    children: vi.fn(),
    findOne: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    archive: vi.fn(),
    restore: vi.fn(),
  },
}));

const treeMock = vi.mocked(pagesService.tree);
const childrenMock = vi.mocked(pagesService.children);
const createMock = vi.mocked(pagesService.create);
const updateMock = vi.mocked(pagesService.update);
const archiveMock = vi.mocked(pagesService.archive);

function node(overrides: Partial<PageTreeNode> = {}): PageTreeNode {
  return {
    id: "p1",
    title: "Page one",
    parentId: null,
    position: "a0",
    archivedAt: null,
    updatedAt: new Date("2026-10-08T00:00:00.000Z"),
    icon: null,
    hasChildren: false,
    ...overrides,
  };
}

function wrapper() {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return {
    client,
    Wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  };
}

describe("page tree data layer", () => {
  it("loads the top-level tree", async () => {
    treeMock.mockResolvedValue([node()]);
    const { Wrapper } = wrapper();
    const { result } = renderHook(() => usePageTree(), { wrapper: Wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toHaveLength(1);
    expect(treeMock).toHaveBeenCalledTimes(1);
  });

  it("lazily loads children only when a parent is set and enabled", async () => {
    childrenMock.mockResolvedValue([node({ id: "c1", parentId: "p1" })]);
    const { Wrapper } = wrapper();

    const idle = renderHook(() => usePageChildren(null), {
      wrapper: Wrapper,
    });
    expect(idle.result.current.fetchStatus).toBe("idle");
    expect(childrenMock).not.toHaveBeenCalled();
    idle.unmount();

    const { result } = renderHook(() => usePageChildren("p1"), {
      wrapper: Wrapper,
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(childrenMock).toHaveBeenCalledWith("p1");
    expect(result.current.data?.map((page) => page.id)).toEqual(["c1"]);
  });

  it("renames optimistically and rolls back on error", async () => {
    treeMock.mockResolvedValue([node()]);
    updateMock.mockRejectedValueOnce(new Error("offline"));
    const { Wrapper, client } = wrapper();
    client.setQueryData(["pages", "tree"], [node()]);

    const { result } = renderHook(() => useRenamePage(), {
      wrapper: Wrapper,
    });
    result.current.mutate({ id: "p1", title: "Renamed" });

    // Optimistic title lands before the server responds.
    await waitFor(() => {
      const cached = client.getQueryData<PageTreeNode[]>(["pages", "tree"]);
      expect(cached?.[0].title).toBe("Renamed");
    });
    // Rejection rolls back to the snapshot.
    await waitFor(() => {
      const cached = client.getQueryData<PageTreeNode[]>(["pages", "tree"]);
      expect(cached?.[0].title).toBe("Page one");
    });
    expect(updateMock).toHaveBeenCalledWith("p1", { title: "Renamed" });
  });

  it("creates children optimistically and settles on the server row", async () => {
    const parent = node();
    const created: PageSummary = {
      id: "c9",
      title: "Child",
      parentId: "p1",
      position: null,
      archivedAt: null,
      updatedAt: new Date("2026-10-08T00:00:00.000Z"),
      icon: null,
    };
    const realChild = node({
      id: "c9",
      title: "Child",
      parentId: "p1",
      position: null,
    });
    treeMock.mockResolvedValue([parent]);
    childrenMock.mockResolvedValue([realChild]);
    createMock.mockResolvedValue(created);
    const { Wrapper, client } = wrapper();
    client.setQueryData(["pages", "tree"], [parent]);

    const kids = renderHook(() => usePageChildren("p1"), {
      wrapper: Wrapper,
    });
    await waitFor(() => expect(kids.result.current.isSuccess).toBe(true));

    const { result } = renderHook(() => useCreatePage(), {
      wrapper: Wrapper,
    });
    result.current.mutate({ title: "Child", parentId: "p1" });

    // Temp node appears immediately behind the server row.
    await waitFor(() => {
      const cached = client.getQueryData<PageTreeNode[]>([
        "pages",
        "children",
        "p1",
      ]);
      expect(cached).toHaveLength(2);
      expect(cached?.[1].title).toBe("Child");
    });
    // Settle invalidates; the refetch returns the server row only.
    await waitFor(() => {
      const cached = client.getQueryData<PageTreeNode[]>([
        "pages",
        "children",
        "p1",
      ]);
      expect(cached).toHaveLength(1);
      expect(cached?.[0].id).toBe("c9");
    });
    expect(createMock).toHaveBeenCalledWith({ title: "Child", parentId: "p1" });
  });

  it("archives optimistically", async () => {
    treeMock.mockResolvedValue([node()]);
    archiveMock.mockResolvedValue(node());
    const { Wrapper, client } = wrapper();
    client.setQueryData(["pages", "tree"], [node()]);

    const { result } = renderHook(() => useArchivePage(), {
      wrapper: Wrapper,
    });
    result.current.mutate("p1");

    await waitFor(() => {
      expect(client.getQueryData(["pages", "tree"])).toEqual([]);
    });
    expect(archiveMock).toHaveBeenCalledWith("p1");
  });
});
