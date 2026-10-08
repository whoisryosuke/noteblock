import { useQuery } from "@tanstack/react-query";
import { searchService } from "../services/api/search";

/**
 * Search results for a query string. Debouncing lives with the caller
 * (the modal debounces keystrokes before passing `query` in); the query
 * is disabled while the modal is closed.
 */
export function useSearch(query: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ["search", query],
    queryFn: () => searchService.search(query),
    enabled: options?.enabled ?? true,
    staleTime: 30_000,
  });
}
