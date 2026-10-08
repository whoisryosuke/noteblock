import {
  $getNodeByKey,
  $getRoot,
  $isElementNode,
  $parseSerializedNode,
  $setSelection,
  type ElementNode,
  type LexicalEditor,
  type NodeKey,
  type SerializedLexicalNode,
} from "lexical";
import {
  BLOCK_TYPES,
  BLOCK_TYPE_TO_KIND,
  type BlockKind,
} from "shared/blocks";
import type { BlockType } from "shared/types";
import { lexicalTypeToBlockType } from "../serialization";
import {
  convertBlock,
  createBlockId,
} from "../nodes/block";
import { CustomCalloutNode } from "../nodes/CalloutNode";
import { CustomCodeNode } from "../nodes/CodeNode";
import {
  CustomHeading1Node,
  CustomHeading2Node,
} from "../nodes/HeadingNode";
import { CustomParagraphNode } from "../nodes/ParagraphNode";
import { CustomQuoteNode } from "../nodes/QuoteNode";
import type { CustomLexicalNode } from "../../../types/nodes";

/** Turn-into targets: every registry kind except the child page. */
export type TurnIntoKind = Exclude<BlockKind, "child_page">;

export const TURN_INTO_TARGETS: TurnIntoKind[] = (
  Object.keys(BLOCK_TYPES) as BlockKind[]
).filter((kind): kind is TurnIntoKind => kind !== "child_page");

const KIND_FACTORIES: Record<TurnIntoKind, () => ElementNode> = {
  paragraph: () => new CustomParagraphNode(),
  heading1: () => new CustomHeading1Node(),
  heading2: () => new CustomHeading2Node(),
  quote: () => new CustomQuoteNode(),
  callout: () => new CustomCalloutNode(),
  code: () => new CustomCodeNode(),
};

/**
 * The registry kind of a top-level block, or null for unknown keys,
 * nested blocks, and unmapped (legacy) node types.
 */
export function getBlockKind(
  editor: LexicalEditor,
  blockKey: NodeKey,
): BlockKind | null {
  return editor.read(() => {
    const node = $getNodeByKey(blockKey);
    if (!node || node.getParent()?.getKey() !== $getRoot().getKey()) {
      return null;
    }
    let type: BlockType;
    try {
      type = lexicalTypeToBlockType(node.getType());
    } catch {
      return null;
    }
    // Partial by design: dormant legacy types map to nothing.
    return BLOCK_TYPE_TO_KIND[type as keyof typeof BLOCK_TYPE_TO_KIND] ?? null;
  });
}

/**
 * Convert a block to another type, preserving id/position/content in a
 * single update (via `convertBlock`). Null for unknown keys, nested
 * blocks, and non-element blocks (e.g. child pages).
 */
export function turnBlockInto(
  editor: LexicalEditor,
  blockKey: NodeKey,
  kind: TurnIntoKind,
): NodeKey | null {
  const factory = KIND_FACTORIES[kind];
  if (!factory) return null;
  let source: ElementNode | null = null;
  editor.read(() => {
    const node = $getNodeByKey(blockKey);
    if (
      node &&
      $isElementNode(node) &&
      node.getParent()?.getKey() === $getRoot().getKey()
    ) {
      source = node;
    }
  });
  if (!source) return null;
  try {
    return convertBlock(editor, source, factory);
  } catch {
    return null;
  }
}

/**
 * Duplicate a block directly below itself with a fresh block ID, in a
 * single update. Content round-trips through the node's own
 * `exportBlock` (children filled) so variants, languages, and formatting
 * survive. Null for child pages (the link is unique — duplicating is
 * meaningless), unknown keys, and nested blocks.
 */
export function duplicateBlock(
  editor: LexicalEditor,
  blockKey: NodeKey,
): NodeKey | null {
  let newKey: NodeKey | null = null;
  editor.update(() => {
    const rootKey = $getRoot().getKey();
    const node = $getNodeByKey(blockKey);
    if (!node || node.getKey() === rootKey) return;
    if (node.getParent()?.getKey() !== rootKey) return;
    if (node.getType() === "custom-child-page") return;
    const exportBlock = (node as Partial<CustomLexicalNode>).exportBlock;
    if (typeof exportBlock !== "function") return;
    const json = exportBlock.call(node) as SerializedLexicalNode & {
      blockId?: string;
    };
    json.blockId = createBlockId();
    const clone = $parseSerializedNode(json);
    node.insertAfter(clone);
    newKey = clone.getKey();
    if ($isElementNode(clone)) {
      $setSelection(clone.select());
    }
  });
  editor.focus();
  return newKey;
}

/**
 * Delete a top-level block in a single update. Persistence (including
 * the child-page archive lifecycle) flows through SyncPlugin's delete
 * path, which is type-agnostic. False for unknown keys and nested blocks.
 */
export function deleteBlock(
  editor: LexicalEditor,
  blockKey: NodeKey,
): boolean {
  let deleted = false;
  editor.update(() => {
    const rootKey = $getRoot().getKey();
    const node = $getNodeByKey(blockKey);
    if (!node || node.getKey() === rootKey) return;
    if (node.getParent()?.getKey() !== rootKey) return;
    node.remove();
    deleted = true;
  });
  editor.focus();
  return deleted;
}
