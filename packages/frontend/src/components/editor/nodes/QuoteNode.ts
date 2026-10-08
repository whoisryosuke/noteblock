import {
  QuoteNode,
  type SerializedQuoteNode,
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

export type SerializedCustomQuoteNode = Spread<
  { blockId: string },
  SerializedQuoteNode
>;

/**
 * Quote block. Follows the `CustomParagraphNode` pattern: stable block ID,
 * stamped JSON, framework-restored children (see ParagraphNode notes).
 */
export class CustomQuoteNode extends QuoteNode {
  __blockId: string;

  static getType(): string {
    return "custom-quote";
  }

  static clone(node: CustomQuoteNode): CustomQuoteNode {
    // Key preservation is contractual (Lexical verifies it in dev).
    return new CustomQuoteNode(node.__blockId, node.getKey());
  }

  constructor(blockId?: string, key?: NodeKey) {
    super(key);
    this.__blockId = createBlockId(blockId);
  }

  getBlockId(): string {
    return getBlockId(this.getLatest()) ?? createBlockId();
  }

  exportJSON(): SerializedCustomQuoteNode {
    const base = super.exportJSON() as SerializedCustomQuoteNode;
    return stampBlockJSON(base, "custom-quote", this.getBlockId());
  }

  exportBlock(): SerializedCustomQuoteNode {
    const json = this.exportJSON();
    json.children = exportChildrenJSON(this);
    return json;
  }

  static importJSON(serialized: SerializedCustomQuoteNode): CustomQuoteNode {
    const node = new CustomQuoteNode(readBlockId(serialized));
    node.setFormat(serialized.format);
    node.setIndent(serialized.indent);
    node.setDirection(serialized.direction);
    // Children are appended by Lexical's parser after this returns.
    return node;
  }
}

/**
 * Single-class replacement, so `withKlass` is set (unlike headings):
 * stock `QuoteNode` transforms and listeners also apply to our node.
 */
export const quoteNodeConfig: LexicalNodeConfig = {
  replace: QuoteNode,
  with: () => new CustomQuoteNode(),
  withKlass: CustomQuoteNode,
};
