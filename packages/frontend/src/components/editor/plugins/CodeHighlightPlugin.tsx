import { useEffect } from "react";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { registerCodeHighlighting } from "@lexical/code";

/**
 * Prism highlighting (tokenizes code lines into `CodeHighlightNode`s) plus
 * the stock Tab / Shift+Tab indentation handlers. Reuses the deprecated
 * `@lexical/code` re-export (same function as `@lexical/code-prism`;
 * revisit on Lexical upgrade).
 */
export default function CodeHighlightPlugin() {
  const [editor] = useLexicalComposerContext();

  useEffect(() => {
    return registerCodeHighlighting(editor);
  }, [editor]);

  return null;
}
