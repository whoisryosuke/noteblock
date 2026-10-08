import type { ManifestOptions, VitePWAOptions } from "vite-plugin-pwa";

/**
 * PWA shell config (P6.1), kept as pure data so it is unit-testable.
 * Colors come from the design-system gray scale (light values; the app
 * boots light before any theme choice).
 */

export const PWA_THEME_COLOR = "#fcfcfc";
export const PWA_BACKGROUND_COLOR = "#fcfcfc";

export const pwaManifest: Partial<ManifestOptions> = {
  name: "Noteblock",
  short_name: "Noteblock",
  description: "Block-based notes",
  theme_color: PWA_THEME_COLOR,
  background_color: PWA_BACKGROUND_COLOR,
  display: "standalone",
  scope: "/",
  start_url: "/",
  icons: [
    {
      src: "icons/icon-192.png",
      sizes: "192x192",
      type: "image/png",
    },
    {
      src: "icons/icon-512.png",
      sizes: "512x512",
      type: "image/png",
    },
    {
      src: "icons/maskable-512.png",
      sizes: "512x512",
      type: "image/png",
      purpose: "maskable",
    },
  ],
};

/** API paths are never cached: offline editing is a non-goal for v1. */
const API_PATH_PATTERN = /^\/(pages|blocks|search|folders)(\?|$|\/)/;

export function isApiRequest(url: URL): boolean {
  return API_PATH_PATTERN.test(url.pathname);
}

export const pwaWorkbox: NonNullable<VitePWAOptions["workbox"]> = {
  globPatterns: ["**/*.{js,css,html,ico,png,svg,woff,woff2}"],
  runtimeCaching: [
    {
      urlPattern: ({ url }: { url: URL }) => isApiRequest(url),
      handler: "NetworkOnly",
    },
  ],
};

export const pwaOptions = {
  registerType: "prompt",
  includeAssets: ["favicon.svg"],
  manifest: pwaManifest,
  workbox: pwaWorkbox,
} satisfies Partial<VitePWAOptions>;
