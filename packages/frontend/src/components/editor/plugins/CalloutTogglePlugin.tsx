import { useEffect } from "react";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
  $getNearestNodeFromDOMNode,
  CLICK_COMMAND,
  COMMAND_PRIORITY_LOW,
} from "lexical";
import {
  CALLOUT_TOGGLE_SELECTOR,
  CustomCalloutNode,
  nextCalloutVariant,
} from "../nodes/CalloutNode";

/**
 * Handles the callout icon button rendered by `CustomCalloutNode.createDOM`.
 * Clicking it cycles the variant (info → tip → warning → danger → info),
 * preserving the emoji. preventDefault keeps the caret where it was.
 * Emoji editing UI lands with the block menu (P4.2).
 */
export default function CalloutTogglePlugin() {
  const [editor] = useLexicalComposerContext();

  useEffect(() => {
    return editor.registerCommand(
      CLICK_COMMAND,
      (event) => {
        const { target } = event;
        const button =
          target instanceof HTMLElement
            ? target.closest(CALLOUT_TOGGLE_SELECTOR)
            : null;
        if (!(button instanceof HTMLElement)) return false;
        event.preventDefault();
        editor.update(() => {
          const node = $getNearestNodeFromDOMNode(button);
          if (node instanceof CustomCalloutNode) {
            node.setVariant(nextCalloutVariant(node.getVariant()));
          }
        });
        return true;
      },
      COMMAND_PRIORITY_LOW,
    );
  }, [editor]);

  return null;
}
