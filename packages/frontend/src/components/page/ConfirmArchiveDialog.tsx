import { Dialog } from "@base-ui/react/dialog";
import { css } from "../../../styled-system/css";

const backdropStyle = css({
  position: "fixed",
  inset: 0,
  // Mode-independent scrim (identical in light and dark by design).
  backgroundColor: "black/40",
});

const popupStyle = css({
  position: "fixed",
  top: "50%",
  left: "50%",
  transform: "translate(-50%, -50%)",
  backgroundColor: "gray.1",
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: "gray.7",
  borderRadius: 3,
  boxShadow: "lg",
  p: 4,
  minWidth: "20rem",
  maxWidth: "90vw",
  display: "flex",
  flexDirection: "column",
  gap: 2,
});

const titleStyle = css({
  fontWeight: "semibold",
  fontSize: 3,
  color: "gray.12",
});

const descriptionStyle = css({
  fontSize: 2,
  color: "gray.11",
});

const actionsStyle = css({
  display: "flex",
  justifyContent: "flex-end",
  gap: 2,
  mt: 2,
});

const buttonStyle = css({
  px: 3,
  py: 1,
  borderRadius: 2,
  cursor: "pointer",
  color: "gray.12",
  "@media (hover: none)": { minHeight: 11 },
  _hover: { backgroundColor: "gray.3" },
});

const dangerStyle = css({
  px: 3,
  py: 1,
  borderRadius: 2,
  cursor: "pointer",
  backgroundColor: "red.9",
  // Mode-independent pairing: red.9 is identical in light and dark.
  color: "white",
  "@media (hover: none)": { minHeight: 11 },
  _hover: { backgroundColor: "red.10" },
});

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  hasChildren: boolean;
  onConfirm: () => void;
};

/**
 * Archive confirmation. Always explicit (never deletes outright):
 * pages with subpages warn that the subtree goes with them.
 */
export default function ConfirmArchiveDialog({
  open,
  onOpenChange,
  title,
  hasChildren,
  onConfirm,
}: Props) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className={backdropStyle} />
        <Dialog.Popup className={popupStyle}>
          <Dialog.Title className={titleStyle}>
            Archive “{title || "Untitled"}”?
          </Dialog.Title>
          <Dialog.Description className={descriptionStyle}>
            {hasChildren
              ? "Its subpages will be archived too. You can undo this right after."
              : "You can undo this right after archiving."}
          </Dialog.Description>
          <div className={actionsStyle}>
            <Dialog.Close className={buttonStyle}>Cancel</Dialog.Close>
            <button
              type="button"
              className={dangerStyle}
              onClick={() => {
                onConfirm();
                onOpenChange(false);
              }}
            >
              Archive
            </button>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
