import { createContext, useContext } from "react";

type SearchModalApi = {
  openSearch: () => void;
  closeSearch: () => void;
  isOpen: boolean;
  setOpen: (open: boolean) => void;
};

const SearchModalContext = createContext<SearchModalApi | null>(null);

/** Open/close the global search modal (provider lives in `Layout`). */
export function useSearchModal(): SearchModalApi {
  const api = useContext(SearchModalContext);
  if (!api) {
    throw new Error("useSearchModal must be used inside SearchModalProvider");
  }
  return api;
}

export { SearchModalContext };
export type { SearchModalApi };
