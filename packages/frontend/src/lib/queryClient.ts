import { QueryClient } from "@tanstack/react-query";

/**
 * Shared query client (P3.1). Defaults are intentional for now:
 * refetch-on-mount/focus keeps sidebar, header, editor cards, and search
 * fresh against the local API without manual invalidation.
 */
export const queryClient = new QueryClient();
