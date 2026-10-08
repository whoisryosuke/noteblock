import { useEffect } from "react";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { HEADING, registerMarkdownShortcuts } from "@lexical/markdown";

/**
 * Markdown shortcuts for the block types implemented so far. Only HEADING
 * for now (`# `, `## ` → our H1/H2 via the replace config; `###`+ downgrades
 * to H2 in `headingNodeConfig`). QUOTE/CODE join this list in P2.3/P2.5.
 */
const ENABLED_TRANSFORMERS = [HEADING];

export default function MarkdownPlugin() {
  const [editor] = useLexicalComposerContext();

  useEffect(() => {
    return registerMarkdownShortcuts(editor, ENABLED_TRANSFORMERS);
  }, [editor]);

  return null;
}
