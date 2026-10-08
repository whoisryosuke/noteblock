import { Toast } from "@base-ui/react/toast";
import { useNavigate } from "@tanstack/react-router";
import type { ToastActionData } from "../components/ui/Toaster";
import { useArchivePage, useRestorePage } from "./usePages";

/**
 * Archive flow shared by the sidebar rows and the page header (P3.5):
 * archive → toast with Undo (restore) → redirect when the open page
 * itself was archived (to its parent, else `fallbackId`, else `/`).
 */
export function useArchiveFlow() {
  const { useToastManager } = Toast;
  const toastManager = useToastManager<ToastActionData>();
  const archivePage = useArchivePage();
  const restorePage = useRestorePage();
  const navigate = useNavigate();

  const archive = (input: {
    id: string;
    title: string;
    parentId: string | null;
    activeId?: string;
    fallbackId?: string;
  }) => {
    archivePage.mutate(input.id, {
      onSuccess: (summary) => {
        toastManager.add({
          title: `Archived “${input.title || "Untitled"}”`,
          data: {
            actionLabel: "Undo",
            onAction: () => {
              restorePage.mutate(input.id);
            },
          },
        });
        if (input.activeId === input.id) {
          const target =
            summary.parentId ?? input.parentId ?? input.fallbackId;
          if (target) {
            void navigate({
              to: "/page/$pageId",
              params: { pageId: target },
            });
          } else {
            void navigate({ to: "/" });
          }
        }
      },
    });
  };

  return { archive, archiving: archivePage.isPending };
}
