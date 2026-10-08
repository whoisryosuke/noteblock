// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { SearchHit } from "shared/search";
import SearchModalProvider from "./SearchModal";
import { useSearchModal } from "../../hooks/useSearchModal";
import { usePageDetail } from "../../hooks/usePages";
import { useSearch } from "../../hooks/useSearch";

vi.mock("../../hooks/useSearch", () => ({
  useSearch: vi.fn(),
}));

vi.mock("../../hooks/usePages", () => ({
  usePageDetail: vi.fn(),
  usePageTree: vi.fn(),
  usePageChildren: vi.fn(),
  useCreatePage: vi.fn(),
  useRenamePage: vi.fn(),
  usePageIcon: vi.fn(),
  useArchivePage: vi.fn(),
  useRestorePage: vi.fn(),
}));

const navigateMock = vi.fn();

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    children,
    onClick,
    ...rest
  }: {
    children: ReactNode;
    onClick?: () => void;
    to: string;
    params?: Record<string, string>;
    className?: string;
  }) => (
    <a
      href={rest.to}
      {...rest}
      onClick={(event) => {
        event.preventDefault();
        onClick?.();
      }}
    >
      {children}
    </a>
  ),
  useNavigate: () => navigateMock,
  useParams: () => ({}),
}));

const searchMock = vi.mocked(useSearch);
const detailMock = vi.mocked(usePageDetail);

function hit(title: string, id = title): SearchHit {
  return {
    page: {
      id,
      title,
      parentId: null,
      position: "a0",
      archivedAt: null,
      updatedAt: new Date("2026-10-08T00:00:00.000Z"),
      icon: null,
    },
    titleMatch: true,
    snippets: ["a <mark>match</mark> here"],
  };
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function wrapper() {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>
      <SearchModalProvider>{children}</SearchModalProvider>
    </QueryClientProvider>
  );
  return { Wrapper };
}

function mockSearch(hits: SearchHit[]) {
  searchMock.mockReturnValue({
    data: hits,
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  } as never);
  detailMock.mockReturnValue({ data: undefined } as never);
}

function Opener() {
  const { openSearch } = useSearchModal();
  return (
    <button type="button" onClick={openSearch}>
      Open search
    </button>
  );
}

describe("SearchModal", () => {
  it("opens on Ctrl+K and on the sidebar entry point", async () => {
    const user = userEvent.setup();
    mockSearch([]);
    const { Wrapper } = wrapper();
    render(<Opener />, { wrapper: Wrapper });

    expect(screen.queryByRole("textbox", { name: "Search pages" })).toBeNull();
    await user.keyboard("{Control>}k{/Control}");
    expect(screen.getByRole("textbox", { name: "Search pages" })).toBeDefined();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("textbox", { name: "Search pages" })).toBeNull();

    await user.click(screen.getByRole("button", { name: "Open search" }));
    expect(screen.getByRole("textbox", { name: "Search pages" })).toBeDefined();
  });

  it("debounces typing and renders hits with snippets", async () => {
    const user = userEvent.setup();
    mockSearch([hit("Budget")]);
    const { Wrapper } = wrapper();
    render(<Opener />, { wrapper: Wrapper });
    await user.click(screen.getByRole("button", { name: "Open search" }));

    await user.type(
      screen.getByRole("textbox", { name: "Search pages" }),
      "budg",
    );
    await vi.waitFor(() => {
      expect(searchMock).toHaveBeenCalledWith("budg", expect.anything());
    });
    expect(await screen.findByText("Budget")).toBeDefined();
    expect(screen.getByText("match").tagName).toBe("MARK");
  });

  it("navigates on Enter and closes", async () => {
    const user = userEvent.setup();
    mockSearch([hit("First", "p1"), hit("Second", "p2")]);
    const { Wrapper } = wrapper();
    render(<Opener />, { wrapper: Wrapper });
    await user.click(screen.getByRole("button", { name: "Open search" }));
    await screen.findByText("First");

    await user.keyboard("{ArrowDown}");
    await user.keyboard("{Enter}");
    expect(navigateMock).toHaveBeenCalledWith({
      to: "/page/$pageId",
      params: { pageId: "p2" },
    });
    expect(screen.queryByRole("textbox", { name: "Search pages" })).toBeNull();
  });

  it("shows error state with retry", async () => {
    const user = userEvent.setup();
    const refetch = vi.fn();
    searchMock.mockReturnValue({
      data: undefined,
      isPending: false,
      isError: true,
      refetch,
    } as never);
    const { Wrapper } = wrapper();
    render(<Opener />, { wrapper: Wrapper });
    await user.click(screen.getByRole("button", { name: "Open search" }));

    expect(await screen.findByText(/Search failed/)).toBeDefined();
    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });
});
