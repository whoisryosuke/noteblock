import {
  HeadingNode,
  type SerializedHeadingNode,
} from "@lexical/rich-text";
import {
  type LexicalNodeConfig,
  type NodeKey,
  type Spread,
} from "lexical";
import {
  createBlockId,
  exportChildrenJSON,
  getBlockId,
  readBlockId,
  stampBlockJSON,
} from "./block";

export type SerializedCustomHeadingNode = Spread<
  { blockId: string },
  SerializedHeadingNode
>;

/**
 * H1 block. Follows the `CustomParagraphNode` pattern: stable block ID,
 * stamped JSON, framework-restored children (see ParagraphNode notes).
 * The tag is fixed by the class — conversion between levels goes through
 * `convertBlock` (nodes/block.ts).
 */
export class CustomHeading1Node extends HeadingNode {
  __blockId: string;

  static getType(): string {
    return "custom-heading-1";
  }

  static clone(node: CustomHeading1Node): CustomHeading1Node {
    // Key preservation is contractual (Lexical verifies it in dev).
    return new CustomHeading1Node(node.__blockId, node.getKey());
  }

  constructor(blockId?: string, key?: NodeKey) {
    super("h1", key);
    this.__blockId = createBlockId(blockId);
  }

  getBlockId(): string {
    return getBlockId(this.getLatest()) ?? createBlockId();
  }

  exportJSON(): SerializedCustomHeadingNode {
    const base = super.exportJSON() as SerializedCustomHeadingNode;
    return stampBlockJSON(base, "custom-heading-1", this.getBlockId());
  }

  exportBlock(): SerializedCustomHeadingNode {
    const json = this.exportJSON();
    json.children = exportChildrenJSON(this);
    return json;
  }

  static importJSON(
    serialized: SerializedCustomHeadingNode,
  ): CustomHeading1Node {
    const node = new CustomHeading1Node(readBlockId(serialized));
    node.setFormat(serialized.format);
    node.setIndent(serialized.indent);
    node.setDirection(serialized.direction);
    // Children are appended by Lexical's parser after this returns.
    return node;
  }
}

/** H2 block. Same pattern as H1; tag fixed to `h2`. */
export class CustomHeading2Node extends HeadingNode {
  __blockId: string;

  static getType(): string {
    return "custom-heading-2";
  }

  static clone(node: CustomHeading2Node): CustomHeading2Node {
    return new CustomHeading2Node(node.__blockId, node.getKey());
  }

  constructor(blockId?: string, key?: NodeKey) {
    super("h2", key);
    this.__blockId = createBlockId(blockId);
  }

  getBlockId(): string {
    return getBlockId(this.getLatest()) ?? createBlockId();
  }

  exportJSON(): SerializedCustomHeadingNode {
    const base = super.exportJSON() as SerializedCustomHeadingNode;
    return stampBlockJSON(base, "custom-heading-2", this.getBlockId());
  }

  exportBlock(): SerializedCustomHeadingNode {
    const json = this.exportJSON();
    json.children = exportChildrenJSON(this);
    return json;
  }

  static importJSON(
    serialized: SerializedCustomHeadingNode,
  ): CustomHeading2Node {
    const node = new CustomHeading2Node(readBlockId(serialized));
    node.setFormat(serialized.format);
    node.setIndent(serialized.indent);
    node.setDirection(serialized.direction);
    return node;
  }
}

/**
 * Single replacement for the stock `HeadingNode` (two configs would
 * overwrite each other — registration is keyed by the replaced type).
 * `withKlass` is deliberately unset: no single class covers both levels,
 * and nothing subscribes to the stock type (see P2.2 log).
 */
export const headingNodeConfig: LexicalNodeConfig = {
  replace: HeadingNode,
  with: (node) => {
    const tag = (node as HeadingNode).getTag();
    if (tag === "h1") return new CustomHeading1Node();
    if (tag === "h2") return new CustomHeading2Node();
    // v1 has no H3+: downgrade so pasted/markdown content keeps its text
    // and persists instead of crashing on an unregistered type.
    return new CustomHeading2Node();
  },
};
