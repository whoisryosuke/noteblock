import { describe, expect, it } from "vitest";
import {
  isApiRequest,
  PWA_BACKGROUND_COLOR,
  pwaManifest,
  pwaOptions,
  pwaWorkbox,
  PWA_THEME_COLOR,
} from "./pwa";

describe("PWA shell config", () => {
  it("names the app and matches token colors", () => {
    expect(pwaManifest.name).toBe("Noteblock");
    expect(pwaManifest.short_name).toBe("Noteblock");
    expect(pwaManifest.display).toBe("standalone");
    expect(pwaManifest.theme_color).toBe(PWA_THEME_COLOR);
    expect(pwaManifest.background_color).toBe(PWA_BACKGROUND_COLOR);
    // gray.1 light value from the design preset.
    expect(PWA_THEME_COLOR).toBe("#fcfcfc");
  });

  it("declares installable + maskable icons", () => {
    const icons = [...(pwaManifest.icons ?? [])];
    expect(icons.map((icon) => icon.sizes).sort()).toEqual([
      "192x192",
      "512x512",
      "512x512",
    ]);
    expect(
      icons.find((icon) => icon.sizes === "512x512" && !("purpose" in icon)),
    ).toBeDefined();
    expect(
      icons.find(
        (icon) =>
          "purpose" in icon && icon.purpose === "maskable",
      ),
    ).toBeDefined();
    for (const icon of icons) {
      expect(icon.type).toBe("image/png");
    }
  });

  it("precaches the shell and keeps API traffic network-only", () => {
    expect(pwaWorkbox.globPatterns).toContain("**/*.{js,css,html,ico,png,svg,woff,woff2}");
    const apiRule = (pwaWorkbox.runtimeCaching ?? []).find(
      (rule) => rule.handler === "NetworkOnly",
    );
    expect(apiRule).toBeDefined();
    expect(pwaOptions.registerType).toBe("prompt");
  });

  it("matches API paths regardless of origin", () => {
    for (const path of ["/pages", "/pages/abc", "/blocks/upsert", "/search?q=x", "/folders"]) {
      expect(
        isApiRequest(new URL(`http://localhost:3000${path}`)),
        path,
      ).toBe(true);
    }
    for (const path of ["/", "/page/abc", "/assets/index.js", "/investigation"]) {
      expect(
        isApiRequest(new URL(`http://localhost:1338${path}`)),
        path,
      ).toBe(false);
    }
  });
});
