import { describe, expect, it } from "vitest";
import { extractPlainText } from "./text.js";

const paragraph = (children: unknown[], extra: unknown = {}) => ({
  type: "custom-paragraph",
  version: 1,
  ...(extra as Record<string, unknown>),
  children,
});

const text = (content: string, extra: unknown = {}) => ({
  type: "text",
  version: 1,
  text: content,
  ...(extra as Record<string, unknown>),
});

describe("extractPlainText", () => {
  it("concatenates split text runs, keeping formatting breaks invisible", () => {
    expect(
      extractPlainText(
        paragraph([text("Hello "), text("world", { format: 1 }), text("!")]),
      ),
    ).toBe("Hello world!");
  });

  it("walks nested inline nodes", () => {
    expect(
      extractPlainText(
        paragraph([
          text("see "),
          {
            type: "link",
            children: [text("docs")],
          },
          text(" now"),
        ]),
      ),
    ).toBe("see docs now");
  });

  it("puts nested block nodes on their own lines", () => {
    expect(
      extractPlainText({
        type: "custom-quote",
        children: [
          paragraph([text("First")]),
          paragraph([text("Second")]),
        ],
      }),
    ).toBe("First\nSecond");
  });

  it("keeps code lines apart via linebreaks", () => {
    expect(
      extractPlainText({
        type: "custom-code",
        language: "ts",
        children: [
          { type: "code-highlight", text: "const a = 1;" },
          { type: "linebreak" },
          { type: "code-highlight", text: "const b = 2;" },
        ],
      }),
    ).toBe("const a = 1;\nconst b = 2;");
  });

  it("returns empty for empty, null, and decorator nodes", () => {
    expect(extractPlainText({})).toBe("");
    expect(extractPlainText(null)).toBe("");
    expect(extractPlainText(undefined)).toBe("");
    expect(extractPlainText(paragraph([]))).toBe("");
    expect(
      extractPlainText({ type: "custom-child-page", childPageId: "abc" }),
    ).toBe("");
  });

  it("accepts a JSON string of a block", () => {
    expect(
      extractPlainText(JSON.stringify(paragraph([text("from json")]))),
    ).toBe("from json");
    expect(extractPlainText("not json at all")).toBe("");
  });
});
