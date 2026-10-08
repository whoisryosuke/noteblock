// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import ConfirmArchiveDialog from "./ConfirmArchiveDialog";

afterEach(() => {
  cleanup();
});

describe("ConfirmArchiveDialog", () => {
  it("warns about subpages and confirms", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <ConfirmArchiveDialog
        open
        onOpenChange={onOpenChange}
        title="Parent"
        hasChildren
        onConfirm={onConfirm}
      />,
    );

    expect(
      screen.getByText(/Its subpages will be archived too\./),
    ).toBeDefined();
    await user.click(screen.getByRole("button", { name: "Archive" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("cancels without confirming", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    render(
      <ConfirmArchiveDialog
        open
        onOpenChange={vi.fn()}
        title="Solo"
        hasChildren={false}
        onConfirm={onConfirm}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
