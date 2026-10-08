import {
  CodeNode,
  type SerializedCodeNode,
} from "@lexical/code";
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

export type SerializedCustomCodeNode = Spread<
  { blockId: string },
  SerializedCodeNode
>;

/**
 * Code block. Extends the stock `CodeNode`: language field, Prism
 * highlighting, Tab indentation, and Enter semantics are all inherited —
 * including `CodeHighlightNode.setFormat`, which is a no-op by stock
 * design, so no inline formatting can live inside code.
 */
export class CustomCodeNode extends CodeNode {
  __blockId: string;

  static getType(): string {
    return "custom-code";
  }

  static clone(node: CustomCodeNode): CustomCodeNode {
    // Key preservation is contractual (Lexical verifies it in dev).
    // Language is passed explicitly (base `afterCloneFrom` copies it too).
    return new CustomCodeNode(
      node.getLanguage() ?? undefined,
      node.__blockId,
      node.getKey(),
    );
  }

  constructor(
    language?: string | null,
    blockId?: string,
    key?: NodeKey,
  ) {
    super(language ?? undefined, key);
    this.__blockId = createBlockId(blockId);
  }

  getBlockId(): string {
    return getBlockId(this.getLatest()) ?? createBlockId();
  }

  exportJSON(): SerializedCustomCodeNode {
    const base = super.exportJSON() as SerializedCustomCodeNode;
    return stampBlockJSON(base, "custom-code", this.getBlockId());
  }

  exportBlock(): SerializedCustomCodeNode {
    const json = this.exportJSON();
    json.children = exportChildrenJSON(this);
    return json;
  }

  static importJSON(serialized: SerializedCustomCodeNode): CustomCodeNode {
    const node = new CustomCodeNode(
      serialized.language ?? undefined,
      readBlockId(serialized),
    );
    node.setFormat(serialized.format);
    node.setIndent(serialized.indent);
    node.setDirection(serialized.direction);
    // Children are appended by Lexical's parser after this returns.
    return node;
  }
}

/**
 * Single-class replacement, so `withKlass` is set: stock `CodeNode`
 * transforms and listeners also apply to our node.
 */
export const codeNodeConfig: LexicalNodeConfig = {
  replace: CodeNode,
  with: () => new CustomCodeNode(),
  withKlass: CustomCodeNode,
};
