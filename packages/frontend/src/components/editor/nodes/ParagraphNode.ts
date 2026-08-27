import {
  ParagraphNode,
  type Spread,
  type NodeKey,
  type DOMExportOutput,
  type LexicalEditor,
  type LexicalNodeConfig,
  type SerializedParagraphNode,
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
    return {
      ...super.exportJSON(),
      type: "custom-paragraph",
      version: 1,
      blockId: this.getBlockId(),
    };
  }

  static importJSON(
    serialized: SerializedCustomParagraphNode,
  ): CustomParagraphNode {
    return new CustomParagraphNode(serialized.blockId)
      .setFormat(serialized.format)
      .setIndent(serialized.indent)
      .setDirection(serialized.direction) as CustomParagraphNode;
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
