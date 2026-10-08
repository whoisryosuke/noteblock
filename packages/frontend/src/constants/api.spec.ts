import { describe, expect, it } from "vitest";
import { API_BASE_URL } from "./api";

describe("API_BASE_URL", () => {
  it("is an http(s) URL ending in exactly one slash", () => {
    expect(API_BASE_URL).toMatch(/^https?:\/\/.+\/$/);
    expect(API_BASE_URL.endsWith("//")).toBe(false);
  });
});
