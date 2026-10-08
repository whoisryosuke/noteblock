// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PageTreeNode } from "shared/pages";
import SidebarPages from "./SidebarPages";
import {
  useCreatePage,
  usePageChildren,
  usePageTree,
} from "../../../hooks/usePages";

vi.mock("../../../hooks/usePages", () => ({
  usePageTree: vi.fn(),
  usePageChildren: vi.fn(),
  useCreatePage: vi.fn(),
}));

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    children,
    ...rest
  }: {
    children: ReactNode;
    to: string;
    params?: Record<string, string>;
    className?: string;
  }) => (
    <a href={rest.to} {...rest}>
      {children}
    </a>
  ),
  useNavigate: () => vi.fn().mockResolvedValue(undefined),
  useParams: () => ({ pageId: "active-1" }),
}));

const treeMock = vi.mocked(usePageTree);
const childrenMock = vi.mocked(usePageChildren);
const createMock = vi.mocked(useCreatePage);

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  localStorage.clear();
});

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
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, Wrapper };
}

function mockTree(nodes: PageTreeNode[]) {
  treeMock.mockReturnValue({
    data: nodes,
    isPending: false,
    isError: false,
  } as never);
  childrenMock.mockReturnValue({ data: undefined } as never);
  createMock.mockReturnValue({ mutate: vi.fn() } as never);
}

describe("SidebarPages tree", () => {
  beforeEach(() => {
    mockTree([node()]);
  });

  it("renders top-level pages with icons and titles", () => {
    const { Wrapper } = wrapper();
    render(<SidebarPages />, { wrapper: Wrapper });
    expect(screen.getByText("Page one")).toBeDefined();
    expect(screen.getByText("Pages")).toBeDefined();
  });

  it("shows no toggle for rows without children", () => {
    const { Wrapper } = wrapper();
    render(<SidebarPages />, { wrapper: Wrapper });
    expect(
      screen.queryByRole("button", { name: /Expand|Collapse/ }),
    ).toBeNull();
  });

  it("expands a parent on toggle click and lazily loads children", async () => {
    const user = userEvent.setup();
    mockTree([node({ id: "p1", hasChildren: true })]);
    childrenMock.mockReturnValue({
      data: [node({ id: "c1", title: "Child", parentId: "p1" })],
    } as never);
    const { Wrapper } = wrapper();
    render(<SidebarPages />, { wrapper: Wrapper });

    expect(childrenMock).toHaveBeenCalledWith("p1", { enabled: false });

    await user.click(screen.getByRole("button", { name: "Expand Page one" }));
    expect(childrenMock).toHaveBeenCalledWith("p1", { enabled: true });
    expect(await screen.findByText("Child")).toBeDefined();
    expect(
      localStorage.getItem("noteblock:sidebar-expanded:v1"),
    ).toContain("p1");
  });

  it("restores expanded state from local storage", () => {
    localStorage.setItem(
      "noteblock:sidebar-expanded:v1",
      JSON.stringify(["p1"]),
    );
    mockTree([node({ id: "p1", hasChildren: true })]);
    childrenMock.mockReturnValue({
      data: [node({ id: "c1", title: "Child", parentId: "p1" })],
    } as never);
    const { Wrapper } = wrapper();
    render(<SidebarPages />, { wrapper: Wrapper });
    expect(childrenMock).toHaveBeenCalledWith("p1", { enabled: true });
    expect(screen.getByText("Child")).toBeDefined();
  });

  it("creates a child from the row button and expands the parent", async () => {
    const user = userEvent.setup();
    const mutate = vi.fn(
      (
        _input: unknown,
        opts?: { onSuccess?: (page: { id: string }) => void },
      ) => {
        opts?.onSuccess?.({ id: "new-1" });
      },
    );
    mockTree([node({ id: "p1", hasChildren: true })]);
    childrenMock.mockReturnValue({ data: [] } as never);
    createMock.mockReturnValue({ mutate } as never);
    const { Wrapper } = wrapper();
    render(<SidebarPages />, { wrapper: Wrapper });

    expect(childrenMock).toHaveBeenCalledWith("p1", { enabled: false });

    await user.click(
      screen.getByRole("button", { name: "Add subpage to Page one" }),
    );
    expect(mutate).toHaveBeenCalledWith(
      { title: "New page", parentId: "p1" },
      expect.anything(),
    );
    // onSuccess auto-expands the parent, enabling the children query.
    expect(childrenMock).toHaveBeenCalledWith("p1", { enabled: true });
  });

  it("creates root pages from the New page button", async () => {
    const user = userEvent.setup();
    const mutate = vi.fn();
    createMock.mockReturnValue({ mutate } as never);
    const { Wrapper } = wrapper();
    render(<SidebarPages />, { wrapper: Wrapper });

    await user.click(screen.getByRole("button", { name: "New page" }));
    expect(mutate).toHaveBeenCalledWith(
      { title: "New page" },
      expect.anything(),
    );
  });

  it("expands and collapses with arrow keys", async () => {
    const user = userEvent.setup();
    mockTree([node({ id: "p1", hasChildren: true })]);
    childrenMock.mockReturnValue({
      data: [node({ id: "c1", title: "Child", parentId: "p1" })],
    } as never);
    const { Wrapper } = wrapper();
    render(<SidebarPages />, { wrapper: Wrapper });

    const link = screen.getByText("Page one");
    link.focus();
    await user.keyboard("{ArrowRight}");
    expect(await screen.findByText("Child")).toBeDefined();

    await user.keyboard("{ArrowLeft}");
    expect(screen.queryByText("Child")).toBeNull();
  });

  it("highlights the active page", () => {
    mockTree([node({ id: "active-1", title: "Active" })]);
    const { Wrapper } = wrapper();
    render(<SidebarPages />, { wrapper: Wrapper });
    expect(screen.getByText("Active").closest('[aria-current="page"]')).toBeDefined();
  });
});
