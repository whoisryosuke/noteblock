import { useEffect } from "react";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { HEADING, QUOTE, registerMarkdownShortcuts } from "@lexical/markdown";
import { CALLOUT_MARKDOWN } from "../nodes/CalloutNode";

/**
 * Markdown shortcuts for the block types implemented so far: HEADING
 * (`# `, `## `), QUOTE (`> `), and CALLOUT (`> [!note|tip|warning|danger] `)
 * create our nodes via replace configs and factories. CODE joins in P2.5.
 */
const ENABLED_TRANSFORMERS = [HEADING, QUOTE, CALLOUT_MARKDOWN];

export default function MarkdownPlugin() {
  const [editor] = useLexicalComposerContext();

  useEffect(() => {
    return registerMarkdownShortcuts(editor, ENABLED_TRANSFORMERS);
  }, [editor]);

  return null;
}
