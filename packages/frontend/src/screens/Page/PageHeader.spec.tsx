// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { PageSummary } from "shared/pages";
import PageHeader from "./PageHeader";
import {
  usePageChildren,
  usePageDetail,
  usePageIcon,
  useRenamePage,
  useRestorePage,
} from "../../hooks/usePages";
import { useArchiveFlow } from "../../hooks/useArchiveFlow";

vi.mock("../../hooks/usePages", () => ({
  usePageDetail: vi.fn(),
  usePageChildren: vi.fn(),
  useRenamePage: vi.fn(),
  usePageIcon: vi.fn(),
  useRestorePage: vi.fn(),
}));

vi.mock("../../hooks/useArchiveFlow", () => ({
  useArchiveFlow: vi.fn(),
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
const childrenMock = vi.mocked(usePageChildren);
const renameMock = vi.mocked(useRenamePage);
const iconMock = vi.mocked(usePageIcon);
const restoreMock = vi.mocked(useRestorePage);
const archiveFlowMock = vi.mocked(useArchiveFlow);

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
  childrenMock.mockReturnValue({ data: [] } as never);
  renameMock.mockReturnValue({ mutate: vi.fn() } as never);
  iconMock.mockReturnValue({ mutate: vi.fn() } as never);
  restoreMock.mockReturnValue({ mutate: vi.fn() } as never);
  archiveFlowMock.mockReturnValue({ archive: vi.fn() } as never);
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

  it("deletes through the menu with confirm when children exist", async () => {
    const user = userEvent.setup();
    const archive = vi.fn();
    mockDetail(summary({ id: "p1", title: "Parent" }));
    childrenMock.mockReturnValue({
      data: [summary({ id: "c1", title: "Child", parentId: "p1" })],
    } as never);
    archiveFlowMock.mockReturnValue({ archive } as never);
    render(<PageHeader id="p1" />);

    await user.click(screen.getByLabelText("Actions for Parent"));
    await user.click(await screen.findByRole("menuitem", { name: "Delete" }));
    expect(
      await screen.findByText(/Its subpages will be archived too\./),
    ).toBeDefined();
    await user.click(screen.getByRole("button", { name: "Archive" }));
    expect(archive).toHaveBeenCalledWith({
      id: "p1",
      title: "Parent",
      parentId: null,
      activeId: "p1",
    });
  });

  it("shows an archived banner with restore", async () => {
    const user = userEvent.setup();
    const mutate = vi.fn();
    mockDetail(
      summary({ id: "p1", archivedAt: new Date("2026-10-08T00:00:00.000Z") }),
    );
    restoreMock.mockReturnValue({ mutate } as never);
    render(<PageHeader id="p1" />);

    expect(screen.getByText("This page is archived.")).toBeDefined();
    await user.click(screen.getByRole("button", { name: "Restore" }));
    expect(mutate).toHaveBeenCalledWith("p1");
  });
});
