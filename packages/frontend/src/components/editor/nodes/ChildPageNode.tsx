import {
  DecoratorNode,
  type LexicalNode,
  type NodeKey,
  type SerializedLexicalNode,
  type Spread,
} from "lexical";
import type { JSX } from "react";
import ChildPageBlock from "../ChildPageBlock";
import {
  createBlockId,
  getBlockId,
  readBlockId,
  stampBlockJSON,
} from "./block";

export type SerializedChildPageNode = Spread<
  { blockId: string; childPageId: string },
  SerializedLexicalNode
>;

/**
 * Child-page embed: a non-editable, atomic block rendering the child's
 * icon + title as a navigable link (§3.1 hybrid model). The `childPageId`
 * is the source of truth; title/icon resolve live in `ChildPageBlock`.
 *
 * Not convertible via `convertBlock` (decorators carry no children) —
 * the block menu hides conversion actions for this type.
 */
export class CustomChildPageNode extends DecoratorNode<JSX.Element | null> {
  __blockId: string;
  __childPageId: string;

  static getType(): string {
    return "custom-child-page";
  }

  static clone(node: CustomChildPageNode): CustomChildPageNode {
    // Key preservation is contractual (Lexical verifies it in dev).
    return new CustomChildPageNode(
      node.__childPageId,
      node.__blockId,
      node.getKey(),
    );
  }

  constructor(childPageId: string, blockId?: string, key?: NodeKey) {
    super(key);
    this.__childPageId = childPageId;
    this.__blockId = createBlockId(blockId);
  }

  getBlockId(): string {
    return getBlockId(this.getLatest()) ?? createBlockId();
  }

  getChildPageId(): string {
    return this.getLatest().__childPageId;
  }

  isInline(): boolean {
    return false;
  }

  isIsolated(): boolean {
    return true;
  }

  createDOM(): HTMLElement {
    // Unstyled wrapper: visuals come from the React component's Panda
    // classes (a bare div keeps this file token-clean).
    return document.createElement("div");
  }

  updateDOM(): boolean {
    return false;
  }

  decorate(): JSX.Element | null {
    const latest = this.getLatest();
    return <ChildPageBlock childPageId={latest.__childPageId} />;
  }

  exportJSON(): SerializedChildPageNode {
    const stamped = stampBlockJSON(
      {} as SerializedChildPageNode,
      "custom-child-page",
      this.getBlockId(),
    );
    stamped.childPageId = this.getChildPageId();
    return stamped;
  }

  exportBlock(): SerializedChildPageNode {
    // Atomic: no children to fill (unlike element blocks).
    return this.exportJSON();
  }

  static importJSON(serialized: SerializedChildPageNode): CustomChildPageNode {
    const node = new CustomChildPageNode(
      typeof serialized.childPageId === "string"
        ? serialized.childPageId
        : "",
      readBlockId(serialized),
    );
    // Children are N/A (atomic); the framework appends nothing.
    return node;
  }
}

export function $createChildPageNode(
  childPageId: string,
  blockId?: string,
): CustomChildPageNode {
  return new CustomChildPageNode(childPageId, blockId);
}

export function $isChildPageNode(
  node: LexicalNode | null | undefined,
): node is CustomChildPageNode {
  return node instanceof CustomChildPageNode;
}
