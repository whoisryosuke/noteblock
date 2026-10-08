/**
 * Minimal page-change bus (P2.6). `ChildPageBlock` subscribes so embedded
 * titles/icons update live when the child changes elsewhere (sidebar
 * rename, icon picker, archive). P3.1 replaces this with TanStack Query
 * cache subscriptions.
 */
export type PageChangeKind = "created" | "updated" | "archived" | "restored";

export type PageChangeListener = (pageId: string, kind: PageChangeKind) => void;

const listeners = new Set<PageChangeListener>();

export function emitPageChange(pageId: string, kind: PageChangeKind): void {
  for (const listener of [...listeners]) {
    try {
      listener(pageId, kind);
    } catch (error) {
      console.error("page change listener failed", error);
    }
  }
}

export function onPageChange(listener: PageChangeListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
