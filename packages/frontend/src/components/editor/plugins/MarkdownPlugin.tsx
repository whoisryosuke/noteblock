import { useEffect } from "react";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { HEADING, QUOTE, registerMarkdownShortcuts } from "@lexical/markdown";

/**
 * Markdown shortcuts for the block types implemented so far: HEADING
 * (`# `, `## `) and QUOTE (`> `) create our nodes via the replace configs.
 * CODE joins this list in P2.5.
 */
const ENABLED_TRANSFORMERS = [HEADING, QUOTE];

export default function MarkdownPlugin() {
  const [editor] = useLexicalComposerContext();

  useEffect(() => {
    return registerMarkdownShortcuts(editor, ENABLED_TRANSFORMERS);
  }, [editor]);

  return null;
}
