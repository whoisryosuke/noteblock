import type { SearchHit } from "shared/search";
import { API_BASE_URL } from "../../constants/api";
import { handleResponse } from "./shared";

const API_ENDPOINT_URL = `${API_BASE_URL}search`;

export const searchService = {
  /**
   * GET /search?q=
   * Grouped page hits (`{page, titleMatch, snippets[]}`). Empty query
   * returns recent pages (same shape, no matches).
   */
  async search(query: string): Promise<SearchHit[]> {
    const url = new URL(API_ENDPOINT_URL);
    url.searchParams.set("q", query);
    const response = await fetch(url.toString());
    return handleResponse<SearchHit[]>(response);
  },
};
