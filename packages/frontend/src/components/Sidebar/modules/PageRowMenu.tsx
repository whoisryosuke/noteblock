import { useState } from "react";
import { BiDotsHorizontalRounded } from "react-icons/bi";
import { Menu } from "@base-ui/react/menu";
import type { PageTreeNode } from "shared/pages";
import { usePageIcon } from "../../../hooks/usePages";
import EmojiPicker from "../../page/EmojiPicker";
import { css } from "../../../../styled-system/css";

const menuButtonStyle = css({
  flexShrink: 0,
  width: 6,
  height: 6,
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  color: "gray.11",
  borderRadius: 2,
  cursor: "pointer",
  "@media (hover: none)": { minWidth: 11, minHeight: 11 },
  _hover: { backgroundColor: "gray.5", color: "gray.12" },
});

const popupStyle = css({
  backgroundColor: "gray.1",
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: "gray.7",
  borderRadius: 3,
  boxShadow: "lg",
  p: 1,
  minWidth: "10rem",
  zIndex: 50,
  display: "flex",
  flexDirection: "column",
  gap: "1px",
});

const itemStyle = css({
  borderRadius: 2,
  px: 2,
  py: 1,
  fontSize: 2,
  color: "gray.12",
  cursor: "pointer",
  outline: "none",
  "@media (hover: none)": { minHeight: 11 },
  "&[data-highlighted]": { backgroundColor: "gray.3" },
});

const dangerItemStyle = css({
  borderRadius: 2,
  px: 2,
  py: 1,
  fontSize: 2,
  color: "red.11",
  cursor: "pointer",
  outline: "none",
  "@media (hover: none)": { minHeight: 11 },
  "&[data-highlighted]": { backgroundColor: "red.3" },
});

type Props = {
  node: PageTreeNode;
  onRename: () => void;
  onDelete: () => void;
  className?: string;
};

/**
 * Row overflow menu: rename inline, archive (with confirm upstream).
 * Base UI Menu gives keyboard nav, typeahead, roles, and Escape.
 */
export default function PageRowMenu({ node, onRename, onDelete, className }: Props) {
  const setPageIcon = usePageIcon();
  const [pickerOpen, setPickerOpen] = useState(false);

  return (
    <Menu.Root>
      <Menu.Trigger
        className={`${menuButtonStyle} ${className ?? ""}`}
        aria-label={`Actions for ${node.title || "Untitled"}`}
      >
        <BiDotsHorizontalRounded />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner sideOffset={4} align="end">
          <Menu.Popup className={popupStyle}>
            <Menu.Item className={itemStyle} onClick={onRename}>
              Rename
            </Menu.Item>
            <EmojiPicker
              open={pickerOpen}
              onOpenChange={setPickerOpen}
              onSelect={(emoji) =>
                setPageIcon.mutate({
                  id: node.id,
                  icon: { type: "EMOJI", value: emoji },
                })
              }
              onRemoveIcon={
                node.icon
                  ? () => setPageIcon.mutate({ id: node.id, icon: null })
                  : undefined
              }
            >
              <span className={itemStyle}>Change icon…</span>
            </EmojiPicker>
            <Menu.Item className={dangerItemStyle} onClick={onDelete}>
              Delete
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
