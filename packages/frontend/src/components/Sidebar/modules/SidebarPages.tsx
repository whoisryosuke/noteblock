import { useEffect, useState } from "react";
import { BiChevronDown, BiChevronRight, BiPlus } from "react-icons/bi";
import { Link, useNavigate, useParams } from "@tanstack/react-router";
import Heading from "../../ui/Typography/Heading";
import PageIcon from "../../page/PageIcon";
import ConfirmArchiveDialog from "../../page/ConfirmArchiveDialog";
import type { PageTreeNode } from "shared/pages";
import {
  useCreatePage,
  usePageChildren,
  usePageTree,
  useRenamePage,
} from "../../../hooks/usePages";
import { useArchiveFlow } from "../../../hooks/useArchiveFlow";
import PageRowMenu from "./PageRowMenu";
import { css } from "../../../../styled-system/css";

const STORAGE_KEY = "noteblock:sidebar-expanded:v1";

const headerStyle = css({
  display: "flex",
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "space-between",
  px: 2,
  py: 1,
});

const rowStyle = css({
  display: "flex",
  alignItems: "center",
  gap: 1,
  pr: 1,
  borderRadius: 2,
  minHeight: 8,
  _hover: {
    backgroundColor: "gray.3",
    "& .row-toggle": { display: "inline-flex" },
    "& .row-icon": { display: "none" },
    "& .row-add": { opacity: 1 },
  },
  _focusWithin: {
    backgroundColor: "gray.3",
    "& .row-toggle": { display: "inline-flex" },
    "& .row-icon": { display: "none" },
    "& .row-add": { opacity: 1 },
  },
  "& .row-toggle": { display: "none" },
  '&[data-expanded="true"] .row-toggle': { display: "inline-flex" },
  '&[data-expanded="true"] .row-icon': { display: "none" },
  "& .row-add": { opacity: 0 },
  "@media (hover: none)": {
    "& .row-toggle": { display: "inline-flex" },
    "& .row-icon": { display: "none" },
    "& .row-add": { opacity: 1 },
  },
});

const activeRowStyle = css({
  backgroundColor: "gray.4",
  fontWeight: "medium",
});

const iconAreaStyle = css({
  flexShrink: 0,
  width: 6,
  height: 8,
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  color: "gray.11",
  borderRadius: 2,
  cursor: "pointer",
  "@media (hover: none)": { minWidth: 11, minHeight: 11 },
});

const titleStyle = css({
  flex: 1,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
  color: "gray.12",
  textDecoration: "none",
  fontSize: 2,
  py: 1,
  "&:focus-visible": {
    outlineWidth: "2px",
    outlineStyle: "solid",
    outlineColor: "blue.8",
    outlineOffset: "-2px",
  },
});

const addStyle = css({
  flexShrink: 0,
  width: 6,
  height: 6,
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  color: "gray.11",
  borderRadius: 2,
  cursor: "pointer",
  "@media (hover: none)": { minWidth: 11, minHeight: 11 },
  _hover: { backgroundColor: "gray.5", color: "gray.12" },
});

const newPageStyle = css({
  display: "flex",
  alignItems: "center",
  gap: 2,
  width: "100%",
  px: 2,
  py: 1,
  mt: 2,
  borderRadius: 2,
  color: "gray.11",
  cursor: "pointer",
  textAlign: "start",
  "@media (hover: none)": { minHeight: 11 },
  _hover: { backgroundColor: "gray.3", color: "gray.12" },
});

const statusStyle = css({
  color: "gray.10",
  fontSize: 2,
  px: 2,
  py: 1,
});

const INDENT_PX = 12;

function readExpanded(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Set();
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(
        parsed.filter((id): id is string => typeof id === "string"),
      );
    }
  } catch {
    // Corrupt state starts collapsed.
  }
  return new Set();
}

type RowProps = {
  node: PageTreeNode;
  depth: number;
  activeId: string | undefined;
  fallbackId: string | undefined;
  expanded: Set<string>;
  onToggle: (id: string) => void;
  onCreateChild: (parentId: string) => void;
};

const renameInputStyle = css({
  flex: 1,
  minWidth: 0,
  fontSize: 2,
  color: "gray.12",
  backgroundColor: "gray.3",
  borderRadius: 2,
  px: 1,
  py: 1,
  border: "none",
  outline: "none",
});

function PageTreeRow({
  node,
  depth,
  activeId,
  fallbackId,
  expanded,
  onToggle,
  onCreateChild,
}: RowProps) {
  const isActive = node.id === activeId;
  const isExpanded = expanded.has(node.id);
  const { data: children } = usePageChildren(node.id, {
    enabled: isExpanded,
  });
  const renamePage = useRenamePage();
  const { archive } = useArchiveFlow();
  const [renaming, setRenaming] = useState(false);
  const [draft, setDraft] = useState(node.title);
  const [confirming, setConfirming] = useState(false);

  const commitRename = () => {
    const title = draft.trim();
    if (title.length > 0 && title !== node.title) {
      renamePage.mutate({ id: node.id, title });
    }
    setRenaming(false);
  };

  const requestDelete = () => {
    if (node.hasChildren) {
      setConfirming(true);
    } else {
      archive({
        id: node.id,
        title: node.title,
        parentId: node.parentId,
        activeId,
        fallbackId,
      });
    }
  };

  return (
    <div
      role="treeitem"
      aria-level={depth + 1}
      aria-expanded={node.hasChildren ? isExpanded : undefined}
      aria-current={isActive ? "page" : undefined}
      data-id={node.id}
      data-expanded={isExpanded}
    >
      <div
        className={`${rowStyle} ${isActive ? activeRowStyle : ""}`}
        style={{ paddingInlineStart: depth * INDENT_PX }}
      >
        {node.hasChildren ? (
          <button
            type="button"
            className={`row-toggle ${iconAreaStyle}`}
            onClick={() => onToggle(node.id)}
            aria-label={isExpanded ? `Collapse ${node.title}` : `Expand ${node.title}`}
            aria-expanded={isExpanded}
          >
            {isExpanded ? <BiChevronDown /> : <BiChevronRight />}
          </button>
        ) : null}
        <span className={`row-icon ${iconAreaStyle}`} aria-hidden="true">
          <PageIcon icon={node.icon} />
        </span>
        {renaming ? (
          <input
            autoFocus
            className={renameInputStyle}
            aria-label={`Rename ${node.title || "Untitled"}`}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={commitRename}
            onKeyDown={(event) => {
              if (event.key === "Enter") commitRename();
              if (event.key === "Escape") {
                setDraft(node.title);
                setRenaming(false);
              }
            }}
          />
        ) : (
          <Link
            to="/page/$pageId"
            params={{ pageId: node.id }}
            className={titleStyle}
          >
            {node.title || "Untitled"}
          </Link>
        )}
        <button
          type="button"
          className={`row-add ${addStyle}`}
          onClick={() => onCreateChild(node.id)}
          aria-label={`Add subpage to ${node.title || "Untitled"}`}
        >
          <BiPlus />
        </button>
        <PageRowMenu
          node={node}
          className="row-add"
          onRename={() => {
            setDraft(node.title);
            setRenaming(true);
          }}
          onDelete={requestDelete}
        />
      </div>
      {isExpanded && node.hasChildren
        ? (children ?? []).map((child) => (
            <PageTreeRow
              key={child.id}
              node={child}
              depth={depth + 1}
              activeId={activeId}
              fallbackId={fallbackId}
              expanded={expanded}
              onToggle={onToggle}
              onCreateChild={onCreateChild}
            />
          ))
        : null}
      <ConfirmArchiveDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={node.title}
        hasChildren={node.hasChildren}
        onConfirm={() =>
          archive({
            id: node.id,
            title: node.title,
            parentId: node.parentId,
            activeId,
            fallbackId,
          })
        }
      />
    </div>
  );
}

function focusRow(container: HTMLElement, direction: 1 | -1): void {
  const items = [...container.querySelectorAll('[role="treeitem"]')];
  const current = document.activeElement?.closest?.('[role="treeitem"]');
  const index = current ? items.indexOf(current as Element) : -1;
  const next = items[index + direction] as HTMLElement | undefined;
  const target = next?.querySelector("button, a") as HTMLElement | null;
  target?.focus();
}

function handleTreeKeyDown(
  event: React.KeyboardEvent,
  tree: HTMLElement | null,
  onToggle: (id: string) => void,
): void {
  if (!tree) return;
  const target = event.target as HTMLElement;
  const item = target.closest?.('[role="treeitem"]') as HTMLElement | null;
  if (!item?.dataset?.id || !event.key.startsWith("Arrow")) return;
  const id = item.dataset.id;
  const expanded = item.dataset.expanded === "true";
  const hasToggle =
    item.querySelector(".row-toggle") !== null;
  switch (event.key) {
    case "ArrowRight": {
      if (hasToggle && !expanded) {
        event.preventDefault();
        onToggle(id);
      } else {
        const firstChild = item.querySelector(
          '[role="treeitem"] button, [role="treeitem"] a',
        ) as HTMLElement | null;
        if (firstChild && firstChild !== document.activeElement) {
          event.preventDefault();
          firstChild.focus();
        }
      }
      break;
    }
    case "ArrowLeft": {
      if (hasToggle && expanded) {
        event.preventDefault();
        onToggle(id);
      } else {
        const parent = item.parentElement?.closest?.(
          '[role="treeitem"]',
        ) as HTMLElement | null;
        const control = parent?.querySelector(
          ":scope > div button, :scope > div a",
        ) as HTMLElement | null;
        if (control) {
          event.preventDefault();
          control.focus();
        }
      }
      break;
    }
    case "ArrowDown": {
      event.preventDefault();
      focusRow(tree, 1);
      break;
    }
    case "ArrowUp": {
      event.preventDefault();
      focusRow(tree, -1);
      break;
    }
  }
}

const SidebarPages = () => {
  const [expanded, setExpanded] = useState<Set<string>>(readExpanded);
  const navigate = useNavigate();
  const params = useParams({ strict: false }) as { pageId?: string };
  const activeId = params.pageId;
  const { data: roots, isPending, isError } = usePageTree();
  const createPage = useCreatePage();

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...expanded]));
    } catch {
      // Private mode etc. — expanded state just won't persist.
    }
  }, [expanded]);

  const toggle = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const createChild = (parentId: string) => {
    createPage.mutate(
      { title: "New page", parentId },
      {
        onSuccess: (page) => {
          setExpanded((prev) => new Set(prev).add(parentId));
          void navigate({
            to: "/page/$pageId",
            params: { pageId: page.id },
          });
        },
      },
    );
  };

  const createRoot = () => {
    createPage.mutate(
      { title: "New page" },
      {
        onSuccess: (page) => {
          void navigate({
            to: "/page/$pageId",
            params: { pageId: page.id },
          });
        },
      },
    );
  };

  const fallbackId = roots?.[0]?.id;

  return (
    <div>
      <div className={headerStyle}>
        <Heading as="h6">Pages</Heading>
      </div>
      {isPending && <div className={statusStyle}>Loading…</div>}
      {isError && <div className={statusStyle}>Couldn&apos;t load pages.</div>}
      {!isPending && !isError && roots?.length === 0 && (
        <div className={statusStyle}>No pages yet.</div>
      )}
      <div
        role="tree"
        aria-label="Pages"
        onKeyDown={(event) =>
          handleTreeKeyDown(event, event.currentTarget, toggle)
        }
      >
        {(roots ?? []).map((node) => (
          <PageTreeRow
            key={node.id}
            node={node}
            depth={0}
            activeId={activeId}
            fallbackId={fallbackId}
            expanded={expanded}
            onToggle={toggle}
            onCreateChild={createChild}
          />
        ))}
      </div>
      <button type="button" className={newPageStyle} onClick={createRoot}>
        <BiPlus /> New page
      </button>
    </div>
  );
};

export default SidebarPages;
