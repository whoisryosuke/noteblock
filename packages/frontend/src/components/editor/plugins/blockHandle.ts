import {
  $createNodeSelection,
  $getNearestNodeFromDOMNode,
  $getNodeByKey,
  $getRoot,
  $isDecoratorNode,
  $isElementNode,
  $setSelection,
  type LexicalEditor,
  type NodeKey,
} from "lexical";
import { CustomParagraphNode } from "../nodes/ParagraphNode";

/**
 * Left offset of the handle, mirroring the drag plugin's internal `SPACE`.
 * Kept in sync by inspection (`LexicalDraggableBlockPlugin.tsx`); if the
 * plugin ever exposes its positioning, delete `positionHandle` and use it.
 */
export const HANDLE_LEFT_PX = 4;

/**
 * Position the handle against a block element. Mirrors the drag plugin's
 * own math (first-line vertical centering, `translate(left, top)`): the
 * plugin only repositions when the hovered block *changes*, so a
 * ResizeObserver calls this to track height changes while hovering/focused.
 * Zoom is assumed 1 (the app has no zoom control).
 */
export function positionHandle(
  blockElem: HTMLElement,
  handleElem: HTMLElement,
  anchorElem: HTMLElement,
): void {
  const targetRect = blockElem.getBoundingClientRect();
  const anchorRect = anchorElem.getBoundingClientRect();
  const view = blockElem.ownerDocument.defaultView;
  const lineHeight = view
    ? parseInt(view.getComputedStyle(blockElem).lineHeight, 10)
    : NaN;
  const firstLineHeight = Number.isNaN(lineHeight)
    ? targetRect.height
    : lineHeight;
  const handleHeight =
    handleElem.getBoundingClientRect().height || firstLineHeight;
  const top =
    targetRect.top +
    (firstLineHeight - handleHeight) / 2 -
    anchorRect.top +
    anchorElem.scrollTop;

  handleElem.style.display = "flex";
  handleElem.style.opacity = "1";
  handleElem.style.transform = `translate(${HANDLE_LEFT_PX}px, ${top}px)`;
}

export function hideHandle(handleElem: HTMLElement): void {
  handleElem.style.display = "none";
}

/**
 * Resolve the top-level block key for a DOM node inside the editor
 * (climbs through nested content such as code lines or callout bodies).
 * Returns null for the root itself or nodes outside the editor.
 */
export function readAnchoredBlockKey(
  editor: LexicalEditor,
  domNode: Node,
): NodeKey | null {
  return editor.read(() => {
    const rootKey = $getRoot().getKey();
    const node = $getNearestNodeFromDOMNode(domNode);
    if (!node) return null;
    let current = node;
    let parent = current.getParent();
    while (parent && parent.getKey() !== rootKey) {
      current = parent;
      parent = current.getParent();
    }
    if (!parent) return null;
    return current.getKey();
  });
}

/**
 * Insert an empty paragraph directly below a top-level block, move the
 * caret into it, and return the new block's key. Owns its `editor.update`
 * (single undo step). Returns null for unknown keys, the root, and
 * non-top-level blocks (flat model — §3.1).
 */
export function insertParagraphBelow(
  editor: LexicalEditor,
  blockKey: NodeKey,
): NodeKey | null {
  let newKey: NodeKey | null = null;
  editor.update(() => {
    const rootKey = $getRoot().getKey();
    const node = $getNodeByKey(blockKey);
    if (!node || node.getKey() === rootKey) return;
    const parent = node.getParent();
    if (!parent || parent.getKey() !== rootKey) return;
    const paragraph = new CustomParagraphNode();
    node.insertAfter(paragraph);
    newKey = paragraph.getKey();
    $setSelection(paragraph.select());
  });
  editor.focus();
  return newKey;
}

/**
 * Move the selection to a block. Elements take a range selection;
 * decorators (no `select()` in Lexical 0.49) take a node selection.
 * Owns its `editor.update`. Used so a handle click has a visible effect
 * and keyboard users land in the block before the P4.2 menu opens.
 */
export function selectBlock(
  editor: LexicalEditor,
  blockKey: NodeKey,
): boolean {
  let selected = false;
  editor.update(() => {
    const node = $getNodeByKey(blockKey);
    if (!node || node.getKey() === $getRoot().getKey()) return;
    if ($isElementNode(node)) {
      $setSelection(node.select());
      selected = true;
    } else if ($isDecoratorNode(node)) {
      const selection = $createNodeSelection();
      selection.add(node.getKey());
      $setSelection(selection);
      selected = true;
    }
  });
  editor.focus();
  return selected;
}
