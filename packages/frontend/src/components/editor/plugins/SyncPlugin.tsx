import { useEffect } from "react";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $getNodeByKey } from "lexical";

export default function SyncPlugin() {
  // Access the editor through the LexicalComposerContext
  const [editor] = useLexicalComposerContext();
  useEffect(() => {
    // Check for changed elements in editor
    return editor.registerUpdateListener(
      ({ dirtyElements, dirtyLeaves, tags }) => {
        if (tags.has("history-merge")) return; // Skip undo/redo replay noise
        if (dirtyElements.size === 0 && dirtyLeaves.size === 0) return;

        console.log("editor changes: ", dirtyElements, dirtyLeaves);
        const nodeIds: string[] = [];
        for (const [id, updated] of dirtyElements) {
          if (updated) nodeIds.push(id);
        }

        // This gives me dirty "leaves" (aka nodes inside block-level nodes)
        for (const id of dirtyLeaves) {
          nodeIds.push(id);
        }
        editor.getEditorState().read(() => {
          nodeIds.forEach((nodeKey) => {
            const node = $getNodeByKey(nodeKey);

            console.log("got changed node", node);
            if (node && "__blockId" in node)
              console.log("node", node.__blockId);
          });
        });
      },
    );
  }, [editor]);

  return null;
}
