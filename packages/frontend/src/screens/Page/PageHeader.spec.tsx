// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { PageSummary } from "shared/pages";
import PageHeader from "./PageHeader";
import {
  usePageDetail,
  usePageIcon,
  useRenamePage,
} from "../../hooks/usePages";

vi.mock("../../hooks/usePages", () => ({
  usePageDetail: vi.fn(),
  useRenamePage: vi.fn(),
  usePageIcon: vi.fn(),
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
}));

// Stub the heavy picker library (same as EmojiPicker.spec): this spec
// covers header↔picker wiring, not the library itself.
vi.mock("emoji-picker-react", () => ({
  default: ({
    onEmojiClick,
  }: {
    onEmojiClick: (data: { emoji: string; unified: string }) => void;
  }) => (
    <button
      type="button"
      onClick={() => onEmojiClick({ emoji: "🚀", unified: "1f680" })}
    >
      rocket
    </button>
  ),
  EmojiStyle: { NATIVE: "native" },
  Theme: { DARK: "dark", LIGHT: "light", AUTO: "auto" },
}));

const detailMock = vi.mocked(usePageDetail);
const renameMock = vi.mocked(useRenamePage);
const iconMock = vi.mocked(usePageIcon);

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function summary(overrides: Partial<PageSummary> = {}): PageSummary {
  return {
    id: "p1",
    title: "Hello",
    parentId: null,
    position: "a0",
    archivedAt: null,
    updatedAt: new Date("2026-10-08T00:00:00.000Z"),
    icon: null,
    ...overrides,
  };
}

function mockDetail(page: PageSummary, breadcrumb: PageSummary[] = []) {
  detailMock.mockReturnValue({
    data: { page, breadcrumb },
    isPending: false,
    isError: false,
  } as never);
  renameMock.mockReturnValue({ mutate: vi.fn() } as never);
  iconMock.mockReturnValue({ mutate: vi.fn() } as never);
}

describe("PageHeader", () => {
  it("renders breadcrumbs, icon, and title", () => {
    mockDetail(
      summary(),
      [summary({ id: "root", title: "Root" })],
    );
    render(<PageHeader id="p1" />);
    expect(screen.getByText("Root")).toBeDefined();
    expect(screen.getByDisplayValue("Hello")).toBeDefined();
    expect(screen.getByLabelText("Breadcrumbs")).toBeDefined();
  });

  it("saves title edits debounced", async () => {
    const user = userEvent.setup();
    const mutate = vi.fn();
    mockDetail(summary());
    renameMock.mockReturnValue({ mutate } as never);
    render(<PageHeader id="p1" />);

    const input = screen.getByLabelText("Page title");
    await user.clear(input);
    await user.type(input, "New title");

    await vi.waitFor(
      () => {
        expect(mutate).toHaveBeenCalledWith({ id: "p1", title: "New title" });
      },
      { timeout: 5000 },
    );
  });

  it("reverts empty titles instead of saving", async () => {
    const user = userEvent.setup();
    const mutate = vi.fn();
    mockDetail(summary({ title: "Keep me" }));
    renameMock.mockReturnValue({ mutate } as never);
    render(<PageHeader id="p1" />);

    await user.clear(screen.getByLabelText("Page title"));
    await vi.waitFor(
      () => {
        expect(
          (screen.getByLabelText("Page title") as HTMLInputElement).value,
        ).toBe("Keep me");
      },
      { timeout: 5000 },
    );
    expect(mutate).not.toHaveBeenCalled();
  });

  it("picks and removes icons", async () => {
    const user = userEvent.setup();
    const mutate = vi.fn();
    mockDetail(summary({ icon: { type: "EMOJI", value: "🎉" } }));
    iconMock.mockReturnValue({ mutate } as never);
    render(<PageHeader id="p1" />);

    expect(screen.getByText("🎉")).toBeDefined();
    await user.click(screen.getByLabelText("Change page icon"));
    await user.click(await screen.findByRole("button", { name: "rocket" }));
    expect(mutate).toHaveBeenCalledWith({
      id: "p1",
      icon: { type: "EMOJI", value: "🚀" },
    });

    await user.click(screen.getByLabelText("Change page icon"));
    await user.click(await screen.findByText("Remove icon"));
    expect(mutate).toHaveBeenCalledWith({ id: "p1", icon: null });
  });
});
