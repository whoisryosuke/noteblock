import { useCallback, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
  LexicalTypeaheadMenuPlugin,
  useBasicTypeaheadTriggerMatch,
} from "@lexical/react/LexicalTypeaheadMenuPlugin";
import {
  $getRoot,
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  type LexicalEditor,
  type NodeKey,
} from "lexical";
import { css } from "../../../../styled-system/css";
import {
  applySlashOption,
  filterTurnIntoOptions,
  slashTriggerBlockKey,
  SlashOption,
} from "./blockMenuOps";

const popupStyle = css({
  backgroundColor: "gray.1",
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: "gray.7",
  borderRadius: 3,
  boxShadow: "lg",
  p: 1,
  minWidth: "12rem",
  maxWidth: "16rem",
  maxHeight: "20rem",
  overflowY: "auto",
  display: "flex",
  flexDirection: "column",
  gap: "1px",
});

const itemStyle = css({
  display: "flex",
  alignItems: "center",
  gap: 2,
  borderRadius: 2,
  px: 2,
  py: 1,
  fontSize: 2,
  color: "gray.12",
  cursor: "pointer",
  outline: "none",
});

const activeItemStyle = css({
  display: "flex",
  alignItems: "center",
  gap: 2,
  borderRadius: 2,
  px: 2,
  py: 1,
  fontSize: 2,
  color: "gray.12",
  backgroundColor: "gray.3",
  cursor: "pointer",
  outline: "none",
});

const emptyStyle = css({
  px: 2,
  py: 1,
  fontSize: 2,
  color: "gray.10",
});

/**
 * Slash command (stretch): typing `/` on an empty block opens the same
 * registry-driven type picker as the block menu, filtered by label and
 * `keywords`. Shares `TURN_INTO_TARGETS`/`filterTurnIntoOptions` with
 * `BlockMenu` — no duplicated type lists. Arrows/Enter/Escape are the
 * typeahead plugin's native behavior.
 */
export default function SlashMenuPlugin() {
  const [editor] = useLexicalComposerContext();
  const [query, setQuery] = useState<string | null>(null);
  const baseMatch = useBasicTypeaheadTriggerMatch("/", { minLength: 0 });

  const triggerFn = useCallback(
    (text: string, matchEditor: LexicalEditor) => {
      const match = baseMatch(text, matchEditor);
      if (!match) return null;
      // Restrict to slashes typed on otherwise-empty blocks.
      const key = slashTriggerBlockKey(matchEditor, match.matchingString);
      return key ? match : null;
    },
    [baseMatch],
  );

  const options = useMemo(
    () =>
      filterTurnIntoOptions(query ?? "").map((kind) => new SlashOption(kind)),
    [query],
  );

  return (
    <LexicalTypeaheadMenuPlugin<SlashOption>
      onQueryChange={setQuery}
      triggerFn={triggerFn}
      options={options}
      onSelectOption={(option, _textNode, closeMenu, matchingString) => {
        // NOTE: selectOptionAndCleanUp runs this inside `editor.update`,
        // so only mutate inline here — helpers that own their update
        // (turnBlockInto/applySlashOption) would nest and misbehave.
        // Capture the key, close, and defer the real work past commit.
        const selection = $getSelection();
        let key: NodeKey | null = null;
        if ($isRangeSelection(selection) && selection.isCollapsed()) {
          const anchorNode = selection.anchor.getNode();
          const block = $isElementNode(anchorNode)
            ? anchorNode
            : anchorNode.getParent();
          if (
            block &&
            $isElementNode(block) &&
            block.getParent()?.getKey() === $getRoot().getKey() &&
            block.getTextContent() === `/${matchingString}`
          ) {
            key = block.getKey();
          }
        }
        const kind = option.kind;
        closeMenu();
        if (key) {
          const targetKey: NodeKey = key;
          queueMicrotask(() => {
            applySlashOption(editor, targetKey, kind);
          });
        }
      }}
      menuRenderFn={(
        anchorElementRef,
        {
          selectedIndex,
          selectOptionAndCleanUp,
          setHighlightedIndex,
          options: rendered,
        },
      ) =>
        // Portal into the plugin's positioned container (like the default
        // renderer); never reassign its ref (that fights its positioning).
        anchorElementRef.current
          ? createPortal(
              <div
                role="listbox"
                aria-label="Block types"
                className={popupStyle}
              >
                {rendered.length === 0 && (
                  <div className={emptyStyle}>No matching types.</div>
                )}
                {rendered.map((option, index) => (
                  <div
                    key={option.key}
                    role="option"
                    aria-selected={index === selectedIndex}
                    ref={option.setRefElement}
                    className={
                      index === selectedIndex ? activeItemStyle : itemStyle
                    }
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => selectOptionAndCleanUp(option)}
                    onMouseEnter={() => setHighlightedIndex(index)}
                  >
                    {option.title}
                  </div>
                ))}
              </div>,
              anchorElementRef.current,
            )
          : null
      }
    />
  );
}
