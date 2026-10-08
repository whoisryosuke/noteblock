import { useEffect, useRef } from "react";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
  $getNodeByKey,
  $getRoot,
  type LexicalNode,
  type SerializedLexicalNode,
} from "lexical";
import { generateKeyBetween } from "fractional-indexing";
import { blocksService } from "../../../services/api/block";
import { lexicalTypeToBlockType } from "../serialization";
import { getBlockId } from "../nodes/block";
import type { InputJsonValue } from "../../../../../shared/src/generated/prisma/runtime/client";
import type { CustomLexicalNode } from "../../../types/nodes";

const SYNC_DEBOUNCE_MS = 600;

type Props = {
  pageId: string;
  orderMapRef: React.RefObject<Map<string, string>>;
};

export default function SyncPlugin({ pageId, orderMapRef }: Props) {
  const [editor] = useLexicalComposerContext();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function syncNode(
    node: CustomLexicalNode,
    children: LexicalNode[],
    forcedOrder?: string,
  ) {
    const blockId = getBlockId(node);
    if (!blockId) return;

    const index = children.indexOf(node);
    const leftSibling = children[index - 1];
    const rightSibling = children[index + 1];
    const order =
      forcedOrder ??
      computeOrder(orderMapRef.current, leftSibling, rightSibling);

    // Set optimistically so rapid successive moves compute against fresh keys
    orderMapRef.current.set(blockId, order);

    const serialized = node.exportBlock() as SerializedLexicalNode;
    const blockType = lexicalTypeToBlockType(serialized.type);
    const rawChildPageId = (serialized as { childPageId?: unknown })
      .childPageId;
    blocksService
      .upsert({
        id: blockId,
        pageId,
        type: blockType,
        content: serialized as InputJsonValue,
        order,
        // P1.4 contract: child_page links travel as a top-level field.
        ...(blockType === "CHILD_PAGE"
          ? {
              childPageId:
                typeof rawChildPageId === "string" ? rawChildPageId : null,
            }
          : {}),
      })
      .catch((err) => console.error("Failed to sync block", blockId, err));
  }

  useEffect(() => {
    return editor.registerUpdateListener(
      ({ editorState, dirtyElements, dirtyLeaves, tags }) => {
        // Skip programmatic updates (hydration) and undo/redo replay noise
        if (tags.has("hydration") || tags.has("history-merge")) return;
        if (dirtyElements.size === 0 && dirtyLeaves.size === 0) return;

        if (timerRef.current) clearTimeout(timerRef.current);
        const syncNodes = () => {
          editorState.read(() => {
            const root = $getRoot();
            const children = root.getChildren();

            // Get all block IDs for deleting + reordering logic
            const currentBlockIds = new Set<string>();
            const currentBlockIdsOrder: string[] = [];
            children.forEach((child) => {
              const blockId = getBlockId(child);
              if (blockId) {
                currentBlockIds.add(blockId);
                currentBlockIdsOrder.push(blockId);
              }
            });

            // Delete blocks that don't exist anymore
            for (const blockId of orderMapRef.current.keys()) {
              if (!currentBlockIds.has(blockId)) {
                blocksService
                  .remove(blockId)
                  .catch((err) =>
                    console.error("Failed to delete block", blockId, err),
                  );
                orderMapRef.current.delete(blockId);
              }
            }

            // Handle changed/new blocks: dirty leaves map to their block
            // parent; dirty elements map by block id (top-level only).
            const dirtyBlockIds = new Set<string>();
            for (const key of dirtyLeaves) {
              const node = $getNodeByKey(key);
              const parent = node?.getParent();
              if (!parent) continue;
              const parentBlockId = getBlockId(parent);
              if (parentBlockId) dirtyBlockIds.add(parentBlockId);
            }
            // This gives me dirty block-level nodes
            for (const key of dirtyElements.keys()) {
              const node = $getNodeByKey(key);
              if (!node || !isBlockNode(node) || node.getType() == "root")
                continue;
              const blockId = getBlockId(node);
              if (blockId) dirtyBlockIds.add(blockId);
            }

            // Upsert every new/changed block. The reorder branch below only
            // catches drag-moves (same ids, new order); text edits, inserts,
            // and conversions keep the id order, so without this they never
            // reached the DB.
            const nodeByBlockId = new Map<string, LexicalNode>();
            for (const child of children) {
              const id = getBlockId(child);
              if (id) nodeByBlockId.set(id, child);
            }
            for (const blockId of dirtyBlockIds) {
              const node = nodeByBlockId.get(blockId);
              if (node && isBlockNode(node)) {
                syncNode(node as CustomLexicalNode, children);
              }
            }

            // Check for reordered blocks from Lexical DnD plugin.
            // We don't know what block moved, we just get informed the "root"
            // is "dirty". Then we have to basically diff the old and new order of blocks.
            for (const key of dirtyElements.keys()) {
              // Is root dirty?
              const node = $getNodeByKey(key);
              if (!node || node.getType() != "root") continue;

              // Compare old and new order to find moved block.
              // We can only move 1 block at a time, so we loop over the
              // old comparing to the new - and the first item we find inequal,
              // we can safely assume that's the moved block.
              const oldNodeOrder = [...orderMapRef.current]
                // The `Map` is <BlockId, Order> so we sort by fractional index here
                .sort((a, b) => (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0))
                .map(([id]) => id);
              oldNodeOrder.some((prevBlockKey, prevBlockIndex) => {
                const currentBlockId = currentBlockIdsOrder[prevBlockIndex];
                if (currentBlockId !== prevBlockKey) {
                  const blockNode = children.find(
                    (item) => getBlockId(item) == prevBlockKey,
                  );
                  if (blockNode) {
                    syncNode(blockNode as CustomLexicalNode, children);
                    return true;
                  }
                }
              });

              // Found the root? End the loop early.
              break;
            }
          });
        };

        timerRef.current = setTimeout(syncNodes, SYNC_DEBOUNCE_MS);
      },
    );
  }, [editor, pageId, orderMapRef]);

  return null;
}

function isBlockNode(node: LexicalNode): boolean {
  const parent = node.getParent();
  return !parent || parent.getType() === "root";
}

function computeOrder(
  orderMap: Map<string, string>,
  leftSibling: LexicalNode | undefined,
  rightSibling: LexicalNode | undefined,
): string {
  const leftOrder = leftSibling
    ? orderMap.get(getBlockId(leftSibling) ?? "")
    : undefined;
  const rightOrder = rightSibling
    ? orderMap.get(getBlockId(rightSibling) ?? "")
    : undefined;
  return generateKeyBetween(leftOrder ?? null, rightOrder ?? null);
}
