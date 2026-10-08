import { useEffect, useRef } from "react";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import type { SerializedLexicalNode } from "lexical";
import { BLOCK_KIND_TO_BLOCK_TYPE, BLOCK_TYPES, type BlockKind } from "shared/blocks";
import { blocksService } from "../../../services/api/block";
import { BLOCK_TYPE_TO_LEXICAL } from "../serialization";

type Props = {
  pageId: string;
  orderMapRef: React.RefObject<Map<string, string>>;
};

/**
 * Lexical node types this editor build knows how to hydrate, derived from
 * the shared block registry: every `BlockKind` maps to its persisted
 * lexical type, so growing the registry extends hydration automatically.
 * Blocks with other types (e.g. dormant legacy `BlockType`s) are skipped,
 * not crashed on. P1.4 guarantees skipped blocks are never deleted by sync.
 * IMPORTANT: the order map is primed only with loaded blocks — otherwise
 * SyncPlugin would mistake skipped blocks for deletions and remove them.
 */
const KNOWN_LEXICAL_TYPES: ReadonlySet<string> = new Set(
  (Object.keys(BLOCK_TYPES) as BlockKind[]).map(
    (kind) => BLOCK_TYPE_TO_LEXICAL[BLOCK_KIND_TO_BLOCK_TYPE[kind]],
  ),
);

type BlockContent = {
  type?: unknown;
};

function isKnownBlock(content: unknown): content is SerializedLexicalNode {
  return (
    typeof content === "object" &&
    content !== null &&
    KNOWN_LEXICAL_TYPES.has((content as BlockContent).type as string)
  );
}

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

        // Drop blocks with unknown node types (see allowlist above) and
        // work only with the loaded set from here on.
        const knownBlocks = [...blocks]
          .sort((a, b) => (a.order < b.order ? -1 : a.order > b.order ? 1 : 0))
          .filter((block) => isKnownBlock(block.content));

        // Prime the order map so subsequent syncs can compute fractional ranks
        knownBlocks.forEach((block) => {
          orderMapRef.current.set(block.id, block.order);
        });

        console.log("got blocks!", knownBlocks);

        const serializedNodes = knownBlocks.map((block) =>
          JSON.stringify(block.content),
        ) as unknown as SerializedLexicalNode[];

        if (serializedNodes.length === 0) return;

        const editorStateJSONString = `{"root":{"children":[${serializedNodes}],"direction":null,"format":"","indent":0,"type":"root","version":1}}`;
        const editorState = editor.parseEditorState(editorStateJSONString);
        editor.setEditorState(editorState, { tag: "hydration" });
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
