import { describe, expect, it } from "vitest";
import {
  buildTsQuery,
  SEARCH_MAX_PAGES,
  SEARCH_MAX_SNIPPETS,
  tokenizeSearchQuery,
} from "./search.js";

describe("tokenizeSearchQuery", () => {
  it("splits on punctuation and lowercases", () => {
    expect(tokenizeSearchQuery("Quarterly  Budget-Review!")).toEqual([
      "quarterly",
      "budget",
      "review",
    ]);
  });

  it("drops SQL and quoting characters entirely", () => {
    expect(tokenizeSearchQuery(`'; DROP TABLE "Page"; --`)).toEqual([
      "drop",
      "table",
      "page",
    ]);
  });

  it("handles quotes, parens, and plus signs", () => {
    expect(tokenizeSearchQuery(`O'Brien (C++) "quoted"`)).toEqual([
      "o",
      "brien",
      "c",
      "quoted",
    ]);
  });

  it("returns [] for empty and punctuation-only input", () => {
    expect(tokenizeSearchQuery("")).toEqual([]);
    expect(tokenizeSearchQuery("   ")).toEqual([]);
    expect(tokenizeSearchQuery("!!!")).toEqual([]);
  });
});

describe("buildTsQuery", () => {
  it("ANDs tokens with prefix matching on the last token", () => {
    expect(buildTsQuery(["budget", "roadm"])).toBe("budget & roadm:*");
    expect(buildTsQuery(["budget"])).toBe("budget:*");
  });

  it("returns null without tokens", () => {
    expect(buildTsQuery([])).toBeNull();
  });
});

describe("search limits", () => {
  it("caps pages and snippets per page", () => {
    expect(SEARCH_MAX_PAGES).toBe(10);
    expect(SEARCH_MAX_SNIPPETS).toBe(3);
  });
});
