import { describe, expect, it } from "vitest";
import type { Post } from "./example.js";

describe("shared smoke", () => {
  it("resolves shared types", () => {
    const post: Post = {
      id: "1",
      name: "hello",
      url: "https://example.com",
    };
    expect(post.id).toBe("1");
  });
});
