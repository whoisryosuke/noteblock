// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import PageIcon from "./PageIcon";

afterEach(() => {
  cleanup();
});

describe("PageIcon", () => {
  it("renders the emoji for EMOJI icons", () => {
    render(<PageIcon icon={{ type: "EMOJI", value: "🎉" }} />);
    expect(screen.getByRole("img", { name: "Page icon" }).textContent).toBe(
      "🎉",
    );
  });

  it("renders a fallback glyph without an icon", () => {
    const { container } = render(<PageIcon icon={null} />);
    expect(container.textContent).toBe("📄");
    expect(screen.queryByRole("img")).toBeNull();
  });
});
