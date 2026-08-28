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
import type { SerializedCustomParagraphNode } from "../nodes/ParagraphNode";
import type { InputJsonValue } from "../../../../../shared/src/generated/prisma/runtime/client";

const SYNC_DEBOUNCE_MS = 600;

type Props = {
  pageId: string;
  orderMapRef: React.RefObject<Map<string, string>>;
};

export default function SyncPlugin({ pageId, orderMapRef }: Props) {
  const [editor] = useLexicalComposerContext();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return editor.registerUpdateListener(
      ({ editorState, dirtyElements, dirtyLeaves, tags }) => {
        // Skip programmatic updates (hydration) and undo/redo replay noise
        if (tags.has("hydration") || tags.has("history-merge")) return;
        if (dirtyElements.size === 0) return;

        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => {
          editorState.read(() => {
            const root = $getRoot();
            const children = root.getChildren();

            const currentBlockIds = new Set<string>();
            children.forEach((child) => {
              const blockId = getBlockId(child);
              if (blockId) currentBlockIds.add(blockId);
            });

            // --- Deleted blocks: known blockIds no longer present in editor ---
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

            // --- Changed / inserted blocks ---
            for (const [key, isDirty] of dirtyElements) {
              if (!isDirty) continue;
              const node = $getNodeByKey(key);
              if (!node || !isBlockNode(node) || node.getType() == "root")
                continue;

              const blockId = getBlockId(node);
              if (!blockId) continue;

              const index = children.indexOf(node);
              const leftSibling = children[index - 1];
              const rightSibling = children[index + 1];
              const order = computeOrder(
                orderMapRef.current,
                leftSibling,
                rightSibling,
              );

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
                .catch((err) =>
                  console.error("Failed to sync block", blockId, err),
                );
            }
          });
        }, SYNC_DEBOUNCE_MS);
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
