import { useEffect } from "react";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { HEADING, QUOTE, CODE, registerMarkdownShortcuts } from "@lexical/markdown";
import { CALLOUT_MARKDOWN } from "../nodes/CalloutNode";

/**
 * Markdown shortcuts for the block types implemented so far: HEADING
 * (`# `, `## `), QUOTE (`> `), CALLOUT (`> [!note|tip|warning|danger] `),
 * and CODE (``` fences, with language) create our nodes via replace
 * configs and factories.
 */
const ENABLED_TRANSFORMERS = [HEADING, QUOTE, CALLOUT_MARKDOWN, CODE];

export default function MarkdownPlugin() {
  const [editor] = useLexicalComposerContext();

  useEffect(() => {
    return registerMarkdownShortcuts(editor, ENABLED_TRANSFORMERS);
  }, [editor]);

  return null;
}
