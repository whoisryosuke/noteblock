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

  function syncNode(node: CustomLexicalNode, children: LexicalNode[]) {
    const blockId = getBlockId(node);
    if (!blockId) return;

    const index = children.indexOf(node);
    const leftSibling = children[index - 1];
    const rightSibling = children[index + 1];
    const order = computeOrder(orderMapRef.current, leftSibling, rightSibling);

    const serialized = node.exportBlock() as SerializedLexicalNode;
    console.log("block changed + serialized", blockId, serialized);
    blocksService
      .upsert({
        id: blockId,
        page: {
          connect: {
            id: pageId,
          },
        },
        type: lexicalTypeToBlockType(serialized.type),
        content: serialized as InputJsonValue,
        order,
      })
      .then(() => {
        orderMapRef.current.set(blockId, order);
      })
      .catch((err) => console.error("Failed to sync block", blockId, err));
  }

  useEffect(() => {
    return editor.registerUpdateListener(
      ({ editorState, dirtyElements, dirtyLeaves, tags }) => {
        // Skip programmatic updates (hydration) and undo/redo replay noise
        if (tags.has("hydration") || tags.has("history-merge")) return;
        if (dirtyElements.size === 0) return;

        if (timerRef.current) clearTimeout(timerRef.current);
        const syncNodes = () => {
          editorState.read(() => {
            const root = $getRoot();
            const children = root.getChildren();

            // Get all block IDs for deleting + reordering logic
            const currentBlockIds = new Set<string>();
            children.forEach((child) => {
              const blockId = getBlockId(child);
              if (blockId) currentBlockIds.add(blockId);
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

            // Handle changed/new blocks
            // This gives me dirty "leaves" (aka nodes inside block-level nodes)
            // @TODO: We should debounce this - but block-level changes should be immediate/faster
            for (const key of dirtyLeaves) {
              const node = $getNodeByKey(key);
              const parent = node?.getParent();
              if (!parent) return;
              syncNode(parent as unknown as CustomLexicalNode, children);
            }
            // This gives me dirty block-level nodes
            for (const [key, isDirty] of dirtyElements) {
              if (!isDirty) continue;
              const node = $getNodeByKey(key);
              if (!node || !isBlockNode(node) || node.getType() == "root")
                continue;
              syncNode(node as unknown as CustomLexicalNode, children);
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

function getBlockId(node: LexicalNode): string | null {
  if ("__blockId" in node) {
    return (node as unknown as { __blockId: string }).__blockId ?? null;
  }
  return null;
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
