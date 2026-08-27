import { useEffect } from "react";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $getNodeByKey, $getRoot, type LexicalNode } from "lexical";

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
            // Grab the node by ID
            const node = $getNodeByKey(nodeKey);

            // Check if the node has a block-level node parent and export from that
            if (node) {
              const parent = node.getParent();
              if (parent && parent.getType() !== "root") {
                console.log("parent type", parent.getType());
                console.log("parent", parent.__blockId, parent.exportBlock());
              }
            }

            // Or got a top-level block? Handle that
            console.log("got changed node", node);
            if (node && "__blockId" in node) {
              console.log("node", node.__blockId, node.exportBlock());
            }

            // Get the order
            // @TODO: Technically we need to store order on block-level node
            // that allows for actual fractional indexing.
            const root = $getRoot();
            const topLevelNodes = root.getChildren();
            const editedNodes = topLevelNodes.reduce(
              (merge, node, index) => {
                if (nodeIds.includes(node.getKey())) {
                  merge.push({
                    order: index,
                    node,
                  });
                }
                return merge;
              },
              [] as { order: number; node: LexicalNode }[],
            );
            console.log("editedNodes", editedNodes);
          });
        });
      },
    );
  }, [editor]);

  return null;
}
