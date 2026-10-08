// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import Sidebar from "./Sidebar";

vi.mock("./SidebarContent", () => ({
  default: () => <div>Sidebar content</div>,
}));

let mockPathname = "/";

vi.mock("@tanstack/react-router", () => ({
  useRouterState: ({
    select,
  }: {
    select: (state: { location: { pathname: string } }) => string;
  }) => select({ location: { pathname: mockPathname } }),
  Link: ({ children }: { children: ReactNode }) => <a href="/">{children}</a>,
  useNavigate: () => vi.fn(),
  useParams: () => ({}),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  mockPathname = "/";
});

describe("Sidebar responsive drawer", () => {
  it("labels the trigger and closes the drawer on navigation", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Sidebar />);

    const trigger = screen.getByRole("button", { name: "Open sidebar" });
    await user.click(trigger);
    expect(await screen.findByText("Sidebar content")).toBeDefined();

    // Navigating dismisses the overlay drawer (P6.2; close animates out).
    mockPathname = "/page/abc";
    rerender(<Sidebar />);
    await waitFor(
      () => {
        expect(screen.queryByText("Sidebar content")).toBeNull();
      },
      { timeout: 3000 },
    );
  });
});
