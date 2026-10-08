import {
  $getNodeByKey,
  $isElementNode,
  ElementNode,
  type LexicalEditor,
  type LexicalNode,
  type NodeKey,
  type SerializedElementNode,
  type SerializedLexicalNode,
} from "lexical";

/**
 * Shared block-node helpers (P2.1). Every custom block node uses these for
 * stable block identity, so IDs survive hydration, sync, and type
 * conversion. Frontend-only: Lexical stays out of the `shared` package.
 *
 * Identity model: each block-level node carries `__blockId`, assigned once
 * at creation (`crypto.randomUUID()`, or the persisted ID on hydration).
 * The ID is part of the node's JSON (`blockId`) and never changes for the
 * life of the block — including across type conversions (§3.5).
 */

/** Mint a block ID, keeping the persisted one when present. */
export function createBlockId(existing?: string): string {
  return existing ?? crypto.randomUUID();
}

/** Read a node's block ID, or null when it has none. */
export function getBlockId(
  node: LexicalNode | null | undefined,
): string | null {
  if (node === null || node === undefined) return null;
  const id = (node as unknown as { __blockId?: unknown }).__blockId;
  return typeof id === "string" ? id : null;
}

/**
 * Assign a block ID. Call only on fresh nodes (pre-attach) or inside
 * `editor.update` on a writable node.
 */
export function setBlockId(node: LexicalNode, blockId: string): void {
  (node as unknown as { __blockId: string }).__blockId = blockId;
}

/** Read the persisted block ID from serialized JSON, if present. */
export function readBlockId(serialized: object): string {
  const id = (serialized as { blockId?: unknown }).blockId;
  return typeof id === "string" ? id : createBlockId();
}

/**
 * Stamp our base fields onto serialized JSON. Keeps the `version` convention
 * (future migrations) in one place.
 */
export function stampBlockJSON<T extends SerializedLexicalNode>(
  json: T,
  type: string,
  blockId: string,
  version = 1,
): T & { blockId: string } {
  json.type = type;
  json.version = version;
  return Object.assign(json, { blockId });
}

/**
 * Serialize an element's children for persistence. `exportJSON()` leaves
 * `children` empty (the framework fills them during full-state export), so
 * block sync must recurse explicitly. Descends into child lists — never
 * into the node itself (the old code recursed on the same node for
 * non-inline children and never terminated).
 */
export function exportChildrenJSON(
  element: ElementNode,
): SerializedElementNode[] {
  return element.getChildren().map((child) => {
    const json = child.exportJSON() as SerializedElementNode;
    if ($isElementNode(child)) {
      json.children = exportChildrenJSON(child);
    }
    return json;
  });
}

/**
 * Convert a block-level element to another type in exactly one
 * `editor.update`, so undo restores the original in one step (§3.5).
 *
 * Preserves the block ID and the position (replace-in-place), moves (never
 * clones) children so keys and inline formatting survive, and carries over
 * format/indent/direction. Returns the new node's key for focus restore.
 *
 * Throws for missing parents and non-element nodes: decorator blocks
 * (e.g. child pages) do not convert — the menu hides those actions.
 *
 * Must be called outside an `editor.update` (as the block menu does):
 * nested updates queue instead of running, which would silently skip
 * the conversion.
 */
export function convertBlock(
  editor: LexicalEditor,
  source: ElementNode,
  createTarget: () => ElementNode,
): NodeKey {
  let newKey: NodeKey | null = null;
  editor.update(() => {
    const current = $getNodeByKey(source.getKey());
    if (current === null || !$isElementNode(current)) {
      throw new Error("convertBlock: source block no longer exists");
    }
    if (current.getParent() === null) {
      throw new Error("convertBlock: source block is detached");
    }
    const target = createTarget();
    if (!$isElementNode(target)) {
      throw new Error("convertBlock: target must be an element block");
    }
    setBlockId(target, getBlockId(current) ?? createBlockId());
    target.setFormat(current.getFormatType());
    target.setIndent(current.getIndent());
    target.setDirection(current.getDirection());
    for (const child of current.getChildren()) {
      target.append(child);
    }
    newKey = current.replace(target).getKey();
  });
  if (newKey === null) {
    throw new Error("convertBlock: conversion did not run");
  }
  return newKey;
}
