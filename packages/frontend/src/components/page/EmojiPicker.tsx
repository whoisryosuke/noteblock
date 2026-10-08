import { lazy, Suspense, type ReactNode } from "react";
import { Popover } from "@base-ui/react/popover";
import type {
  EmojiClickData,
  EmojiStyle,
  Theme,
} from "emoji-picker-react";
import { css } from "../../../styled-system/css";

const popupStyle = css({
  backgroundColor: "gray.1",
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: "gray.7",
  borderRadius: 3,
  p: 2,
  maxWidth: "calc(100vw - 2rem)",
  boxShadow: "lg",
  zIndex: 50,
  display: "flex",
  flexDirection: "column",
  gap: 2,
});

const removeStyle = css({
  color: "gray.11",
  borderRadius: 2,
  px: 2,
  py: 1,
  textAlign: "start",
  cursor: "pointer",
  "@media (hover: none)": { minHeight: 11 },
  _hover: { backgroundColor: "gray.3" },
});

const loadingStyle = css({
  color: "gray.11",
  p: 4,
  minWidth: "20rem",
  textAlign: "center",
});

// Lazy: the picker (emoji data + styles) only loads on first open (§7
// risks). Only TYPES are imported statically — any value import would
// pull the library into the main chunk and defeat the split.
const LazyPicker = lazy(() => import("emoji-picker-react"));

type Props = {
  /** Controlled open state (callers own focus/trigger behavior). */
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Native emoji character chosen. */
  onSelect: (emoji: string) => void;
  /** Shown when the page already has an icon. */
  onRemoveIcon?: () => void;
  /** `"auto"` follows the OS; pass the app theme when known. */
  theme?: "light" | "dark" | "auto";
  /** Trigger content (rendered inside the popover button — not a button itself). */
  children: ReactNode;
};

/**
 * Our emoji-picker shell around `emoji-picker-react` (swappable: only this
 * file imports the library). Search, categories, and recents come from the
 * library; open state, theming hooks, and the remove action are ours.
 * Base UI Popover gives focus management, roles, Escape/outside-press.
 */
export default function EmojiPicker({
  open,
  onOpenChange,
  onSelect,
  onRemoveIcon,
  theme = "auto",
  children,
}: Props) {
  const handleSelect = (data: EmojiClickData) => {
    onSelect(data.emoji);
    onOpenChange(false);
  };

  return (
    <Popover.Root open={open} onOpenChange={onOpenChange}>
      <Popover.Trigger>{children}</Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner sideOffset={4}>
          <Popover.Popup className={popupStyle}>
            <Suspense
              fallback={<div className={loadingStyle}>Loading emoji…</div>}
            >
              <LazyPicker
                onEmojiClick={handleSelect}
                emojiStyle={"native" as EmojiStyle}
                theme={
                  (theme === "dark"
                    ? "dark"
                    : theme === "light"
                      ? "light"
                      : "auto") as Theme
                }
                autoFocusSearch
              />
            </Suspense>
            {onRemoveIcon && (
              <button type="button" className={removeStyle} onClick={() => {
                onRemoveIcon();
                onOpenChange(false);
              }}>
                Remove icon
              </button>
            )}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
