import { useEffect, useRef, useState } from "react";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { DraggableBlockPlugin_EXPERIMENTAL } from "@lexical/react/LexicalDraggableBlockPlugin";
import { Menu } from "@base-ui/react/menu";
import type { NodeKey } from "lexical";
import type { BlockKind } from "shared/blocks";
import { BiDotsVerticalRounded, BiPlus } from "react-icons/bi";
import { css } from "../../../../styled-system/css";
import BlockMenu from "./BlockMenu";
import {
  deleteBlock,
  duplicateBlock,
  getBlockKind,
  turnBlockInto,
} from "./blockMenuOps";
import {
  hideHandle,
  insertParagraphBelow,
  positionHandle,
  readAnchoredBlockKey,
  selectBlock,
} from "./blockHandle";

const handleStyle = css({
  position: "absolute",
  top: 0,
  left: 0,
  display: "none",
  alignItems: "center",
  gap: 0,
  opacity: 0,
  willChange: "transform",
  zIndex: 10,
  backgroundColor: "gray.1",
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: "gray.7",
  borderRadius: 2,
  boxShadow: "sm",
});

const handleButtonStyle = css({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  width: 7,
  height: 7,
  color: "gray.11",
  cursor: "grab",
  borderRadius: 1,
  // Keep the page scroll from hijacking a long-press drag (P6.3).
  touchAction: "none",
  // 44px targets on touch (1 unit = 4px); desktop density unchanged.
  "@media (hover: none)": { width: 11, height: 11 },
  _hover: { backgroundColor: "gray.3", color: "gray.12" },
  _focusVisible: {
    outlineWidth: "2px",
    outlineStyle: "solid",
    outlineColor: "blue.8",
  },
});

const targetLineStyle = css({
  position: "absolute",
  top: 0,
  left: 0,
  height: "4px",
  background: "blue.9",
  opacity: 0,
  pointerEvents: "none",
  willChange: "transform",
});

type HandleButtonsProps = {
  blockKey: NodeKey | null;
  onInsertBelow: (blockKey: NodeKey) => void;
  onOpenMenu: (blockKey: NodeKey) => void;
};

/**
 * The visible handle: `+` inserts a paragraph below, `⋮` selects the block
 * and opens the block menu.
 *
 * Click-vs-drag disambiguation is the browser's native drag movement
 * threshold: the drag plugin wraps this in `draggable`, so `dragstart`
 * only fires after the pointer moves — a plain click never starts a drag
 * and a drag never fires `click`. No `mousedown` prevention here (that
 * would break the plugin's blur/focus restore).
 */
export function BlockHandleButtons({
  blockKey,
  onInsertBelow,
  onOpenMenu,
}: HandleButtonsProps) {
  return (
    <>
      <button
        type="button"
        className={handleButtonStyle}
        aria-label="Insert block below"
        title="Insert block below"
        onClick={() => {
          if (blockKey) onInsertBelow(blockKey);
        }}
      >
        <BiPlus aria-hidden="true" />
      </button>
      <Menu.Trigger
        className={handleButtonStyle}
        aria-label="Open block menu"
        title="Open block menu"
        onClick={() => {
          if (blockKey) onOpenMenu(blockKey);
        }}
      >
        <BiDotsVerticalRounded aria-hidden="true" />
      </Menu.Trigger>
    </>
  );
}

type MenuState = {
  key: NodeKey;
  kind: BlockKind;
};

type Props = {
  anchorElem: HTMLElement;
  /** Fired after the block is selected and the menu opens. */
  onOpenMenu?: (blockKey: NodeKey) => void;
};

/**
 * Block handle wiring around `DraggableBlockPlugin_EXPERIMENTAL`:
 *
 * - Hovered block (plugin `onElementChanged`) or keyboard-focused block
 *   (`focusin` supplement — the plugin is mousemove-only) anchors the
 *   handle; every block type resolves through `readAnchoredBlockKey`.
 * - A ResizeObserver on the anchored block re-runs `positionHandle`, so
 *   the handle tracks height changes (typing, variant toggles) without
 *   waiting for the next mousemove.
 * - The menu popover portals *inside* the handle root, so `isOnMenu`
 *   stays true while it is open (handle visible, editor focus restored
 *   on blur). P4.3's slash picker reuses `BlockMenu` with its own anchor.
 */
export default function BlockHandlePlugin({ anchorElem, onOpenMenu }: Props) {
  const [editor] = useLexicalComposerContext();
  const menuRef = useRef<HTMLDivElement | null>(null);
  const targetLineRef = useRef<HTMLDivElement | null>(null);
  const [blockKey, setBlockKey] = useState<NodeKey | null>(null);
  const [menu, setMenu] = useState<MenuState | null>(null);
  const anchoredByRef = useRef<"mouse" | "focus" | null>(null);

  // ResizeObserver: track anchored-block height changes.
  useEffect(() => {
    if (typeof ResizeObserver === "undefined") return;
    if (!blockKey || !menuRef.current) return undefined;
    const blockElem = editor.getElementByKey(blockKey);
    const handleElem = menuRef.current;
    if (!blockElem) return undefined;
    const observer = new ResizeObserver(() => {
      positionHandle(blockElem, handleElem, anchorElem);
    });
    observer.observe(blockElem);
    return () => observer.disconnect();
  }, [editor, anchorElem, blockKey]);

  // Focus supplement: the drag plugin only follows the mouse.
  useEffect(() => {
    const onFocusIn = (event: FocusEvent) => {
      const target = event.target as Node | null;
      if (!target || menuRef.current?.contains(target as Node)) return;
      const key = readAnchoredBlockKey(editor, target);
      if (key && key !== blockKey) {
        const blockElem = editor.getElementByKey(key);
        if (blockElem && menuRef.current) {
          positionHandle(blockElem, menuRef.current, anchorElem);
          anchoredByRef.current = "focus";
          setBlockKey(key);
        }
      }
    };
    const onFocusOut = (event: FocusEvent) => {
      const related = event.relatedTarget as Node | null;
      if (related && anchorElem.contains(related)) return;
      if (related && menuRef.current?.contains(related)) return;
      if (anchoredByRef.current === "focus" && menuRef.current) {
        hideHandle(menuRef.current);
        anchoredByRef.current = null;
        setBlockKey(null);
      }
    };
    anchorElem.addEventListener("focusin", onFocusIn);
    anchorElem.addEventListener("focusout", onFocusOut);
    return () => {
      anchorElem.removeEventListener("focusin", onFocusIn);
      anchorElem.removeEventListener("focusout", onFocusOut);
    };
  }, [editor, anchorElem, blockKey]);

  const handleElementChanged = (elem: HTMLElement | null) => {
    if (elem) {
      const key = readAnchoredBlockKey(editor, elem);
      anchoredByRef.current = key ? "mouse" : null;
      setBlockKey(key);
      return;
    }
    // Mouse left: keep a focus-anchored handle visible.
    if (
      anchoredByRef.current === "focus" &&
      blockKey &&
      menuRef.current &&
      anchorElem.contains(document.activeElement)
    ) {
      const blockElem = editor.getElementByKey(blockKey);
      if (blockElem) {
        positionHandle(blockElem, menuRef.current, anchorElem);
        return;
      }
    }
    anchoredByRef.current = null;
    setBlockKey(null);
  };

  const openMenu = (key: NodeKey) => {
    selectBlock(editor, key);
    const kind = getBlockKind(editor, key);
    if (kind) {
      setMenu({ key, kind });
      onOpenMenu?.(key);
    }
  };

  const closeMenu = () => setMenu(null);

  return (
    <Menu.Root
      open={menu !== null}
      onOpenChange={(open) => {
        if (!open) closeMenu();
      }}
    >
      <DraggableBlockPlugin_EXPERIMENTAL
        anchorElem={anchorElem}
        menuRef={menuRef}
        targetLineRef={targetLineRef}
        onElementChanged={handleElementChanged}
        menuComponent={
          <div ref={menuRef} className={handleStyle} role="toolbar" aria-label="Block actions">
            <BlockHandleButtons
              blockKey={blockKey}
              onInsertBelow={(key) => insertParagraphBelow(editor, key)}
              onOpenMenu={openMenu}
            />
            <Menu.Portal container={menuRef}>
              <Menu.Positioner side="right" align="start" sideOffset={4}>
                {menu && (
                  <BlockMenu
                    currentKind={menu.kind}
                    onTurnInto={(kind) => {
                      turnBlockInto(editor, menu.key, kind);
                      closeMenu();
                    }}
                    onInsertBelow={() => {
                      insertParagraphBelow(editor, menu.key);
                      closeMenu();
                    }}
                    onDuplicate={() => {
                      duplicateBlock(editor, menu.key);
                      closeMenu();
                    }}
                    onDelete={() => {
                      deleteBlock(editor, menu.key);
                      closeMenu();
                    }}
                  />
                )}
              </Menu.Positioner>
            </Menu.Portal>
          </div>
        }
        targetLineComponent={
          <div ref={targetLineRef} className={targetLineStyle} />
        }
        isOnMenu={(el) => menuRef.current?.contains(el) ?? false}
      />
    </Menu.Root>
  );
}
