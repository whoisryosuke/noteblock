import type { PageSummary } from "./pages.js";

/**
 * Result shapes for `GET /search` (P5.2). Consumed by the server endpoint
 * and the P5.3 search modal.
 */

export const SEARCH_MAX_PAGES = 10;
export const SEARCH_MAX_SNIPPETS = 3;

/** One grouped hit: the page plus why it matched. */
export type SearchHit = {
  page: PageSummary;
  /** True when the title itself matched (ranked above content-only hits). */
  titleMatch: boolean;
  /** Up to `SEARCH_MAX_SNIPPETS` highlighted (`<mark>`) content excerpts. */
  snippets: string[];
};

/**
 * Split a raw query into safe word tokens (unicode letters/numbers).
 * Everything else (quotes, operators, SQL) is dropped, so the result can
 * be interpolated into a `tsquery` string without quoting hazards
 * (values still travel as bound parameters).
 */
export function tokenizeSearchQuery(query: string): string[] {
  const matches = query.toLowerCase().match(/[\p{L}\p{N}_]+/gu);
  return matches ?? [];
}

/**
 * Build a `tsquery` string from sanitized tokens: all tokens required,
 * prefix matching on the LAST token (`budget & roadm:*`). Tokens come
 * from `tokenizeSearchQuery`, so no quoting or operators can appear.
 */
export function buildTsQuery(tokens: string[]): string | null {
  if (tokens.length === 0) return null;
  const required = tokens.slice(0, -1).map((token) => `${token}`);
  const last = `${tokens[tokens.length - 1]}:*`;
  return [...required, last].join(" & ");
}
