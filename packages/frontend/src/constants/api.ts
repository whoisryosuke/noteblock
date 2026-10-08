// Base URL for the NestJS API. Prefers the Vite-injected env var
// (`VITE_API_URL`, wired from Docker `API_URL` in compose override),
// falling back to local dev. Always ends with exactly one "/".
const fromEnv =
  import.meta.env.VITE_API_URL ?? import.meta.env.API_URL ?? null;
const normalized =
  typeof fromEnv === "string" && fromEnv.length > 0
    ? fromEnv
    : "http://localhost:3000/";
export const API_BASE_URL = normalized.endsWith("/")
  ? normalized
  : `${normalized}/`;

