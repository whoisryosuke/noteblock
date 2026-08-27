import { ParagraphNode, type LexicalNodeConfig } from "lexical";
import { withBlockId } from "./shared/withBlockId";

const CustomParagraphNode = withBlockId(ParagraphNode);

export const paragraphNodeConfig: LexicalNodeConfig = {
  replace: ParagraphNode,
  with: (node) => new CustomParagraphNode(node?.__key),
};
