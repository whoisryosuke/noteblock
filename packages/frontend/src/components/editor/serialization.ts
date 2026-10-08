import type { BlockType } from "shared/types";

/**
 * Maps a Lexical node `type` string to the DB `BlockType` enum value.
 * Only Paragraph is implemented for the MVP; extend this map for new nodes.
 */
const LEXICAL_TO_BLOCK_TYPE: Record<string, BlockType> = {
  "custom-paragraph": "PARAGRAPH",
  "custom-heading-1": "HEADING_1",
  "custom-heading-2": "HEADING_2",
  "custom-quote": "QUOTE",
  "custom-callout": "CALLOUT",
  "custom-code": "CODE",
  "custom-child-page": "CHILD_PAGE",
};

export const BLOCK_TYPE_TO_LEXICAL: Record<BlockType, string> = {
  PARAGRAPH: "custom-paragraph",
  HEADING_1: "custom-heading-1",
  HEADING_2: "custom-heading-2",
  CODE: "custom-code",
  CHILD_PAGE: "custom-child-page",
  LIST: "custom-list",
  TODO: "custom-todo",
  IMAGE: "custom-image",
  VIDEO: "custom-video",
  BOOKMARK: "custom-bookmark",
  CALLOUT: "custom-callout",
  QUOTE: "custom-quote",
};

export function lexicalTypeToBlockType(type: string): BlockType {
  const mapped = LEXICAL_TO_BLOCK_TYPE[type];
  if (!mapped) {
    throw new Error(`No BlockType mapping for lexical type "${type}"`);
  }
  return mapped;
}

export function blockTypeToLexicalType(type: BlockType): string {
  return BLOCK_TYPE_TO_LEXICAL[type];
}
