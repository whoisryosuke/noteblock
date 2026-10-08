// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import OfflineBanner from "./OfflineBanner";
import UpdatePrompt from "./UpdatePrompt";
import { useRegisterSW } from "../../lib/pwaRegister";

vi.mock("../../lib/pwaRegister", () => ({
  useRegisterSW: vi.fn(),
}));

const registerMock = vi.mocked(useRegisterSW);

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("OfflineBanner", () => {
  it("is hidden online and shows on offline events", async () => {
    render(<OfflineBanner />);
    expect(screen.queryByRole("status")).toBeNull();

    act(() => {
      window.dispatchEvent(new Event("offline"));
    });
    expect((await screen.findByRole("status")).textContent).toMatch(/offline/);

    act(() => {
      window.dispatchEvent(new Event("online"));
    });
    expect(screen.queryByRole("status")).toBeNull();
  });
});

describe("UpdatePrompt", () => {
  it("is hidden without a pending update and reloads on confirm", async () => {
    const user = userEvent.setup();
    const updateServiceWorker = vi.fn();
    registerMock.mockReturnValue({
      needRefresh: [true, vi.fn()],
      offlineReady: [false, vi.fn()],
      updateServiceWorker,
    });
    render(<UpdatePrompt />);

    expect(screen.getByRole("status").textContent).toMatch(/new version/);
    await user.click(screen.getByRole("button", { name: "Reload" }));
    expect(updateServiceWorker).toHaveBeenCalledWith(true);
  });

  it("renders nothing when up to date", () => {
    registerMock.mockReturnValue({
      needRefresh: [false, vi.fn()],
      offlineReady: [false, vi.fn()],
      updateServiceWorker: vi.fn(),
    });
    render(<UpdatePrompt />);
    expect(screen.queryByRole("status")).toBeNull();
  });
});
