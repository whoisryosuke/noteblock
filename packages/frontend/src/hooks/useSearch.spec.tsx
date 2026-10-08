// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { SearchHit } from "shared/search";
import { searchService } from "../services/api/search";
import { useSearch } from "./useSearch";

vi.mock("../services/api/search", () => ({
  searchService: {
    search: vi.fn(),
  },
}));

const searchMock = vi.mocked(searchService.search);

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function hit(title: string): SearchHit {
  return {
    page: {
      id: `id-${title}`,
      title,
      parentId: null,
      position: "a0",
      archivedAt: null,
      updatedAt: new Date("2026-10-08T00:00:00.000Z"),
      icon: null,
    },
    titleMatch: true,
    snippets: [],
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

describe("useSearch", () => {
  it("queries the service by query string", async () => {
    searchMock.mockResolvedValue([hit("Found")]);
    const { Wrapper } = wrapper();
    const { result } = renderHook(() => useSearch("found"), {
      wrapper: Wrapper,
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(searchMock).toHaveBeenCalledWith("found");
    expect(result.current.data?.map((h) => h.page.title)).toEqual(["Found"]);
  });

  it("stays disabled until enabled", async () => {
    searchMock.mockResolvedValue([]);
    const { Wrapper } = wrapper();
    const { result } = renderHook(() => useSearch("x", { enabled: false }), {
      wrapper: Wrapper,
    });
    expect(result.current.fetchStatus).toBe("idle");
    expect(searchMock).not.toHaveBeenCalled();
  });
});
