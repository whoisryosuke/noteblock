// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ToasterHost } from "../components/ui/Toaster";
import { useArchiveFlow } from "./useArchiveFlow";
import {
  useArchivePage,
  useRestorePage,
} from "./usePages";

vi.mock("./usePages", async (importOriginal) => {
  const original = await importOriginal<typeof import("./usePages")>();
  return {
    ...original,
    useArchivePage: vi.fn(),
    useRestorePage: vi.fn(),
  };
});

const navigateMock = vi.fn();

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => navigateMock,
}));

const archiveMock = vi.mocked(useArchivePage);
const restoreMock = vi.mocked(useRestorePage);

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
      <ToasterHost>{children}</ToasterHost>
    </QueryClientProvider>
  );
  return { Wrapper };
}

function TestHarness({
  onReady,
}: {
  onReady: (flow: ReturnType<typeof useArchiveFlow>) => void;
}) {
  const flow = useArchiveFlow();
  onReady(flow);
  return null;
}

describe("useArchiveFlow", () => {
  it("archives, toasts with Undo, and redirects the open page", async () => {
    const user = userEvent.setup();
    const archiveMutate = vi.fn(
      (
        _id: string,
        opts?: {
          onSuccess?: (summary: { parentId: string | null }) => void;
        },
      ) => {
        opts?.onSuccess?.({ parentId: "parent-1" });
      },
    );
    const restoreMutate = vi.fn();
    archiveMock.mockReturnValue({ mutate: archiveMutate } as never);
    restoreMock.mockReturnValue({ mutate: restoreMutate } as never);
    const { Wrapper } = wrapper();
    let flow!: ReturnType<typeof useArchiveFlow>;
    render(<TestHarness onReady={(f) => (flow = f)} />, {
      wrapper: Wrapper,
    });

    flow.archive({
      id: "p1",
      title: "Gone",
      parentId: "parent-1",
      activeId: "p1",
    });

    expect(await screen.findByText("Archived “Gone”")).toBeDefined();
    expect(navigateMock).toHaveBeenCalledWith({
      to: "/page/$pageId",
      params: { pageId: "parent-1" },
    });

    // Undo restores.
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(restoreMutate).toHaveBeenCalledWith("p1");
  });

  it("does not redirect other pages", async () => {
    const archiveMutate = vi.fn(
      (
        _id: string,
        opts?: {
          onSuccess?: (summary: { parentId: string | null }) => void;
        },
      ) => {
        opts?.onSuccess?.({ parentId: null });
      },
    );
    archiveMock.mockReturnValue({ mutate: archiveMutate } as never);
    restoreMock.mockReturnValue({ mutate: vi.fn() } as never);
    const { Wrapper } = wrapper();
    let flow!: ReturnType<typeof useArchiveFlow>;
    render(<TestHarness onReady={(f) => (flow = f)} />, {
      wrapper: Wrapper,
    });

    flow.archive({
      id: "p1",
      title: "Gone",
      parentId: null,
      activeId: "other",
      fallbackId: "root-1",
    });

    expect(await screen.findByText('Archived “Gone”')).toBeDefined();
    expect(navigateMock).not.toHaveBeenCalled();
  });
});
