import {
  ParagraphNode,
  type Spread,
  type NodeKey,
  type DOMExportOutput,
  type LexicalEditor,
  type LexicalNodeConfig,
  type SerializedParagraphNode,
} from "lexical";
import {
  createBlockId,
  exportChildrenJSON,
  getBlockId,
  stampBlockJSON,
} from "./block";

export type SerializedCustomParagraphNode = Spread<
  { blockId: string },
  SerializedParagraphNode
>;

export class CustomParagraphNode extends ParagraphNode {
  __blockId: string;

  static getType(): string {
    return "custom-paragraph";
  }

  static clone(node: CustomParagraphNode): CustomParagraphNode {
    // clone must preserve the key and custom state
    return new CustomParagraphNode(node.__blockId, node.__key);
  }

  constructor(blockId?: string, key?: NodeKey) {
    super(key);
    this.__blockId = createBlockId(blockId);
  }

  getBlockId(): string {
    return getBlockId(this.getLatest()) ?? createBlockId();
  }

  setBlockId(blockId: string): void {
    this.getWritable().__blockId = blockId;
  }

  exportJSON(): SerializedCustomParagraphNode {
    const base = super.exportJSON() as SerializedCustomParagraphNode;
    return stampBlockJSON(base, "custom-paragraph", this.getBlockId());
  }

  /**
   * Persistence form for block sync. Fills `children` explicitly:
   * `exportJSON()` leaves them empty (the framework only fills them during
   * full-state export), and the previous hand-rolled recursion re-entered
   * itself on non-inline children instead of descending (P2.1 fix).
   */
  exportBlock(): SerializedCustomParagraphNode {
    const json = this.exportJSON();
    json.children = exportChildrenJSON(this);
    return json;
  }

  static importJSON(
    serialized: SerializedCustomParagraphNode,
  ): CustomParagraphNode {
    const node = new CustomParagraphNode(serialized.blockId);
    node.setFormat(serialized.format);
    node.setIndent(serialized.indent);
    node.setDirection(serialized.direction);
    // Children are appended by Lexical's parser after this returns
    // ($parseSerializedNodeImpl) — nothing to restore here (verified P2.1).
    return node;
  }

  exportDOM(editor: LexicalEditor): DOMExportOutput {
    const output = super.exportDOM(editor);
    if (output.element instanceof HTMLElement) {
      output.element.setAttribute("data-block-id", this.__blockId);
    }
    return output;
  }
}

export const paragraphNodeConfig: LexicalNodeConfig = {
  replace: ParagraphNode,
  with: () => new CustomParagraphNode(),
  withKlass: CustomParagraphNode,
};
