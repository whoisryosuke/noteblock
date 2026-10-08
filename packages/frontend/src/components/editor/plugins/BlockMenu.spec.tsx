// @vitest-environment jsdom
import { Menu } from "@base-ui/react/menu";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import BlockMenu from "./BlockMenu";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function callbacks() {
  return {
    onTurnInto: vi.fn(),
    onInsertBelow: vi.fn(),
    onDuplicate: vi.fn(),
    onDelete: vi.fn(),
  };
}

function renderMenu(
  currentKind: "paragraph" | "child_page" = "paragraph",
  handlers = callbacks(),
) {
  render(
    <Menu.Root defaultOpen>
      <Menu.Trigger>Open</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner>
          <BlockMenu currentKind={currentKind} {...handlers} />
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>,
  );
  return handlers;
}

describe("BlockMenu", () => {
  it("lists every turn-into target with the current type checked", async () => {
    renderMenu("paragraph");
    const menu = await screen.findByRole("menu");
    expect(menu).toBeDefined();
    for (const label of [
      "Text",
      "Heading 1",
      "Heading 2",
      "Callout",
      "Quote",
      "Code",
    ]) {
      expect(
        screen.getByRole("menuitem", { name: new RegExp(label) }),
      ).toBeDefined();
    }
    // No page target, and the current type is marked.
    expect(screen.queryByRole("menuitem", { name: /Page/ })).toBeNull();
    expect(screen.getByLabelText("current type").textContent).toBe("✓");
  });

  it("filters turn-into targets by label and keywords", async () => {
    const user = userEvent.setup();
    renderMenu();
    await screen.findByRole("menu");
    const filter = screen.getByLabelText("Filter block actions");
    await user.type(filter, "head");
    expect((filter as HTMLInputElement).value).toBe("head");
    expect(
      screen.getByRole("menuitem", { name: "Heading 1" }),
    ).toBeDefined();
    expect(
      screen.getByRole("menuitem", { name: "Heading 2" }),
    ).toBeDefined();
    expect(screen.queryByRole("menuitem", { name: "Quote" })).toBeNull();
    expect(screen.queryByRole("menuitem", { name: "Code" })).toBeNull();
  });

  it("hides turn-into and duplicate for child pages", async () => {
    renderMenu("child_page");
    await screen.findByRole("menu");
    expect(screen.queryByText("Turn into")).toBeNull();
    expect(
      screen.queryByRole("menuitem", { name: "Duplicate" }),
    ).toBeNull();
    expect(
      screen.getByRole("menuitem", { name: "Insert paragraph below" }),
    ).toBeDefined();
    expect(screen.getByRole("menuitem", { name: "Delete" })).toBeDefined();
  });

  it("fires action callbacks", async () => {
    const user = userEvent.setup();
    // Clicking an item closes the menu, so each action gets a fresh menu.
    const first = renderMenu();
    await screen.findByRole("menu");
    await user.click(screen.getByRole("menuitem", { name: "Duplicate" }));
    expect(first.onDuplicate).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("menu")).toBeNull();
    cleanup();

    const second = renderMenu();
    await screen.findByRole("menu");
    await user.click(screen.getByRole("menuitem", { name: "Code" }));
    expect(second.onTurnInto).toHaveBeenCalledWith("code");
  });

  it("closes on Escape and returns focus to the trigger", async () => {
    const user = userEvent.setup();
    renderMenu();
    const menu = await screen.findByRole("menu");
    const filter = screen.getByLabelText("Filter block actions");
    expect(document.activeElement).toBe(filter);

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).toBeNull();
    expect(menu).toBeDefined();
    expect(document.activeElement?.textContent).toBe("Open");
  });
});
