import { useEffect, useRef, useState } from "react";
import { Menu } from "@base-ui/react/menu";
import {
  BLOCK_TYPES,
  type BlockKind,
} from "shared/blocks";
import { css } from "../../../../styled-system/css";
import {
  TURN_INTO_TARGETS,
  type TurnIntoKind,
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
  zIndex: 50,
});

const filterStyle = css({
  borderRadius: 2,
  px: 2,
  py: 1,
  mb: 1,
  fontSize: 2,
  color: "gray.12",
  backgroundColor: "gray.3",
  border: "none",
  outline: "none",
  width: "100%",
});

const groupLabelStyle = css({
  px: 2,
  pt: 1,
  fontSize: 1,
  fontWeight: "semibold",
  color: "gray.10",
  textTransform: "uppercase",
  letterSpacing: "wide",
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
  "&[data-highlighted]": { backgroundColor: "gray.3" },
});

const dangerItemStyle = css({
  display: "flex",
  alignItems: "center",
  gap: 2,
  borderRadius: 2,
  px: 2,
  py: 1,
  fontSize: 2,
  color: "red.11",
  cursor: "pointer",
  outline: "none",
  "&[data-highlighted]": { backgroundColor: "red.3" },
});

const checkStyle = css({
  marginInlineStart: "auto",
  color: "gray.11",
});

const emptyStyle = css({
  px: 2,
  py: 1,
  fontSize: 2,
  color: "gray.10",
});

type Action = {
  id: string;
  label: string;
  danger?: boolean;
  run: () => void;
};

type Props = {
  /** Registry kind of the anchored block. */
  currentKind: BlockKind;
  onTurnInto: (kind: TurnIntoKind) => void;
  onInsertBelow: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
};

/**
 * Block menu content: Turn-into (generated from `BLOCK_TYPES`, current
 * type checked) + Insert below / Duplicate / Delete. Turn-into and
 * Duplicate are hidden for child pages, where they are meaningless.
 * The filter matches labels and registry keywords; P4.3 reuses this
 * component for the slash-command picker.
 */
export default function BlockMenu({
  currentKind,
  onTurnInto,
  onInsertBelow,
  onDuplicate,
  onDelete,
}: Props) {
  const [query, setQuery] = useState("");
  const filterRef = useRef<HTMLInputElement | null>(null);
  const isChildPage = currentKind === "child_page";

  // The menu's own keydown handling (typeahead, navigation) sits on the
  // popup and would swallow filter keystrokes (preventDefault before the
  // character is entered). Stop non-Escape keys at the input — natively:
  // React's root listener runs after the popup's native one. Escape still
  // propagates so the menu closes and refocuses the trigger.
  useEffect(() => {
    const input = filterRef.current;
    if (!input) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") return;
      event.stopPropagation();
      if (event.key === "ArrowDown") {
        event.preventDefault();
        const popup = input.closest('[role="menu"]');
        const first = popup?.querySelector(
          '[role="menuitem"]',
        ) as HTMLElement | null;
        first?.focus();
      }
    };
    input.addEventListener("keydown", onKeyDown);
    return () => input.removeEventListener("keydown", onKeyDown);
  }, []);

  const matches = (label: string, keywords: readonly string[] = []) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      label.toLowerCase().includes(q) ||
      keywords.some((keyword) => keyword.toLowerCase().includes(q))
    );
  };

  const turnInto = isChildPage
    ? []
    : TURN_INTO_TARGETS.filter((kind) =>
        matches(BLOCK_TYPES[kind].label, BLOCK_TYPES[kind].keywords),
      );

  const actions: Action[] = [
    { id: "insert", label: "Insert paragraph below", run: onInsertBelow },
    ...(!isChildPage
      ? [{ id: "duplicate", label: "Duplicate", run: onDuplicate }]
      : []),
    { id: "delete", label: "Delete", danger: true, run: onDelete },
  ].filter((action) => matches(action.label));

  return (
    <Menu.Popup className={popupStyle}>
      <input
        // eslint-disable-next-line jsx-a11y/no-autofocus
        autoFocus
        ref={filterRef}
        className={filterStyle}
        aria-label="Filter block actions"
        placeholder="Filter…"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {turnInto.length > 0 && (
        <>
          <div className={groupLabelStyle} role="presentation">
            Turn into
          </div>
          {turnInto.map((kind) => (
            <Menu.Item
              key={kind}
              className={itemStyle}
              onClick={() => onTurnInto(kind)}
            >
              {BLOCK_TYPES[kind].label}
              {kind === currentKind && (
                <span className={checkStyle} aria-label="current type">
                  ✓
                </span>
              )}
            </Menu.Item>
          ))}
        </>
      )}
      {actions.length > 0 && (
        <>
          <div className={groupLabelStyle} role="presentation">
            Actions
          </div>
          {actions.map((action) => (
            <Menu.Item
              key={action.id}
              className={action.danger ? dangerItemStyle : itemStyle}
              onClick={action.run}
            >
              {action.label}
            </Menu.Item>
          ))}
        </>
      )}
      {turnInto.length === 0 && actions.length === 0 && (
        <div className={emptyStyle}>No matching actions.</div>
      )}
    </Menu.Popup>
  );
}
