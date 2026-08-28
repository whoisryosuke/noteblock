import {
  ParagraphNode,
  type Spread,
  type NodeKey,
  type DOMExportOutput,
  type LexicalEditor,
  type LexicalNodeConfig,
  type SerializedParagraphNode,
  $parseSerializedNode,
  type LexicalNode,
} from "lexical";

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
    this.__blockId = blockId ?? crypto.randomUUID();
  }

  getBlockId(): string {
    return this.getLatest().__blockId;
  }

  setBlockId(blockId: string): void {
    this.getWritable().__blockId = blockId;
  }

  exportJSON(): SerializedCustomParagraphNode {
    const base = super.exportJSON() as SerializedCustomParagraphNode;
    base.type = "custom-paragraph";
    base.version = 1;
    base.blockId = this.getBlockId();
    return base;
  }

  exportBlock(): SerializedCustomParagraphNode {
    const base = super.exportJSON() as SerializedCustomParagraphNode;
    base.type = "custom-paragraph";
    base.version = 1;
    base.blockId = this.getBlockId();

    const getChildNodeJSON = (childNode: LexicalNode) => {
      if (childNode.isInline()) {
        console.log("is inline node", childNode.getType());
        return childNode.exportJSON();
      }
      return getChildNodeJSON(childNode);
    };

    // Recursively
    const children = this.getChildren().map(getChildNodeJSON);
    base.children = children;

    return base;
  }

  static importJSON(
    serialized: SerializedCustomParagraphNode,
  ): CustomParagraphNode {
    const node = new CustomParagraphNode(serialized.blockId);
    node.setFormat(serialized.format);
    node.setIndent(serialized.indent);
    node.setDirection(serialized.direction);
    // Lexical handles appending child nodes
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
  with: (node) => new CustomParagraphNode(),
  withKlass: CustomParagraphNode,
};
