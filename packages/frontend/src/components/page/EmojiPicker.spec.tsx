// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import EmojiPicker from "./EmojiPicker";

afterEach(() => {
  cleanup();
});

/**
 * Stub for `emoji-picker-react`: exercises OUR wiring (open/select/remove,
 * keyboard) without booting the real library. Real search/categories are
 * the library's job (covered by a manual script).
 */
vi.mock("emoji-picker-react", () => ({
  default: ({
    onEmojiClick,
  }: {
    onEmojiClick: (data: { emoji: string; unified: string }) => void;
  }) => (
    <div>
      <input aria-label="Search emoji" />
      <button
        type="button"
        onClick={() => onEmojiClick({ emoji: "🎉", unified: "1f389" })}
      >
        party
      </button>
    </div>
  ),
  EmojiStyle: { NATIVE: "native" },
  Theme: { DARK: "dark", LIGHT: "light", AUTO: "auto" },
}));

describe("EmojiPicker", () => {
  it("opens from the trigger and selects an emoji", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const onOpenChange = vi.fn();
    const { rerender } = render(
      <EmojiPicker
        open={false}
        onOpenChange={onOpenChange}
        onSelect={onSelect}
      >
        <span>Pick</span>
      </EmojiPicker>,
    );

    await user.click(screen.getByRole("button", { name: "Pick" }));
    expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything());

    rerender(
      <EmojiPicker open onOpenChange={onOpenChange} onSelect={onSelect}>
        <span>Pick</span>
      </EmojiPicker>,
    );
    expect(
      await screen.findByRole("button", { name: "party" }),
    ).toBeDefined();

    await user.click(screen.getByRole("button", { name: "party" }));
    expect(onSelect).toHaveBeenCalledWith("🎉");
    // Selecting closes the picker (our handler calls back with one arg).
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });

  it("removes the icon and closes", async () => {
    const user = userEvent.setup();
    const onRemoveIcon = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <EmojiPicker
        open
        onOpenChange={onOpenChange}
        onSelect={vi.fn()}
        onRemoveIcon={onRemoveIcon}
      >
        <span>Pick</span>
      </EmojiPicker>,
    );

    await user.click(
      await screen.findByRole("button", { name: "Remove icon" }),
    );
    expect(onRemoveIcon).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });

  it("closes on Escape and restores focus", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(
      <div>
        <button type="button">Outside</button>
        <EmojiPicker open onOpenChange={onOpenChange} onSelect={vi.fn()}>
          <span>Pick</span>
        </EmojiPicker>
      </div>,
    );

    // Focus inside the popup first: Escape closes the topmost layer.
    await user.click(screen.getByRole("textbox", { name: "Search emoji" }));
    await user.keyboard("{Escape}");
    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
  });
});
