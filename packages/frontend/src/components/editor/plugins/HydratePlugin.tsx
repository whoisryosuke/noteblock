import { useEffect, useRef } from "react";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $getRoot, type SerializedLexicalNode } from "lexical";
import { blocksService } from "../../../services/api/block";
import type { Block } from "shared/types";

type Props = {
  pageId: string;
  orderMapRef: React.RefObject<Map<string, string>>;
};

export default function HydratePlugin({ pageId, orderMapRef }: Props) {
  const [editor] = useLexicalComposerContext();
  const hydratedRef = useRef(false);

  useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;
    console.log("hydrating from db");

    let cancelled = false;
    const syncBlocks = async () => {
      try {
        const blocks = await blocksService.findByPage(pageId);
        if (cancelled) return;

        // Prime the order map so subsequent syncs can compute fractional ranks
        blocks.forEach((block) => {
          orderMapRef.current.set(block.id, block.order);
        });

        console.log("got blocks!", blocks);

        const serializedNodes = blocks
          .sort((a, b) => a.order.localeCompare(b.order))
          .map((block) => JSON.stringify(block.content))
          .filter(
            (content): content is NonNullable<typeof content> =>
              content != null,
          ) as unknown as SerializedLexicalNode[];

        if (serializedNodes.length === 0) return;

        console.log("serializedNodes", serializedNodes);

        const editorStateJSONString = `{"root":{"children":[${serializedNodes}],"direction":null,"format":"","indent":0,"type":"root","version":1}}`;
        const editorState = editor.parseEditorState(editorStateJSONString);
        editor.setEditorState(editorState);
      } catch (e) {
        console.error("Failed to hydrate editor from DB", e);
        hydratedRef.current = false;
      }
    };

    syncBlocks();

    return () => {
      cancelled = true;
    };
  }, [editor, pageId, orderMapRef]);

  return null;
}
