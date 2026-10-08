// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { sanitizeSnippet } from "./sanitizeSnippet";

describe("sanitizeSnippet", () => {
  it("keeps mark highlights", () => {
    expect(sanitizeSnippet("a <mark>budget</mark> review")).toBe(
      "a <mark>budget</mark> review",
    );
  });

  it("strips non-mark elements but keeps their text", () => {
    expect(
      sanitizeSnippet(`<script>alert(1)</script>plain <b>bold</b>`),
    ).toBe("plain bold");
  });

  it("strips attributes from marks", () => {
    expect(sanitizeSnippet(`<mark onclick="evil()">x</mark>`)).toBe(
      "<mark>x</mark>",
    );
  });

  it("handles plain text and empty input", () => {
    expect(sanitizeSnippet("nothing to highlight")).toBe(
      "nothing to highlight",
    );
    expect(sanitizeSnippet("")).toBe("");
  });
});
