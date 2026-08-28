import type { LexicalNode, SerializedLexicalNode } from "lexical";

export type CustomLexicalNode = LexicalNode & {
  __blockId: string;
  exportBlock: () => SerializedLexicalNode;
};
