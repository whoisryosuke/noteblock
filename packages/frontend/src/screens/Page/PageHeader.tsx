import { useEffect, useRef, useState } from "react";
import debounce from "lodash.debounce";
import { BiChevronRight, BiDotsHorizontalRounded } from "react-icons/bi";
import { Link } from "@tanstack/react-router";
import { Menu } from "@base-ui/react/menu";
import PageIcon from "../../components/page/PageIcon";
import EmojiPicker from "../../components/page/EmojiPicker";
import ConfirmArchiveDialog from "../../components/page/ConfirmArchiveDialog";
import {
  usePageChildren,
  usePageDetail,
  usePageIcon,
  useRenamePage,
  useRestorePage,
} from "../../hooks/usePages";
import { useArchiveFlow } from "../../hooks/useArchiveFlow";
import { css } from "../../../styled-system/css";

const SAVE_DEBOUNCE_MS = 500;

const headerStyle = css({
  display: "flex",
  flexDirection: "column",
  gap: 2,
  mb: 4,
});

const crumbsStyle = css({
  display: "flex",
  alignItems: "center",
  gap: 1,
  fontSize: 2,
  color: "gray.11",
  flexWrap: "wrap",
});

const crumbWrapStyle = css({
  display: "contents",
});

const crumbStyle = css({
  color: "gray.11",
  textDecoration: "none",
  borderRadius: 2,
  px: 1,
  _hover: { backgroundColor: "gray.3", color: "gray.12" },
});

const titleRowStyle = css({
  display: "flex",
  alignItems: "center",
  gap: 2,
});

const iconButtonStyle = css({
  flexShrink: 0,
  width: 10,
  height: 10,
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  fontSize: 7,
  borderRadius: 2,
  cursor: "pointer",
  "@media (hover: none)": { minWidth: 11, minHeight: 11 },
  _hover: { backgroundColor: "gray.3" },
});

const titleInputStyle = css({
  flex: 1,
  minWidth: 0,
  fontFamily: "heading",
  fontSize: 7,
  fontWeight: "bold",
  lineHeight: "tight",
  color: "gray.12",
  backgroundColor: "transparent",
  border: "none",
  outline: "none",
  px: 1,
  mx: -1,
  borderRadius: 2,
  _placeholder: { color: "gray.9" },
  _focusVisible: {
    outlineWidth: "2px",
    outlineStyle: "solid",
    outlineColor: "blue.8",
  },
});

const statusStyle = css({
  color: "gray.10",
  fontSize: 2,
});

const archivedStyle = css({
  display: "flex",
  alignItems: "center",
  gap: 2,
  backgroundColor: "amber.3",
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: "amber.7",
  color: "amber.11",
  borderRadius: 3,
  px: 3,
  py: 2,
  mb: 2,
  fontSize: 2,
});

const restoreStyle = css({
  fontWeight: "semibold",
  textDecoration: "underline",
  cursor: "pointer",
});

const menuButtonStyle = css({
  flexShrink: 0,
  width: 8,
  height: 8,
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  color: "gray.11",
  borderRadius: 2,
  cursor: "pointer",
  "@media (hover: none)": { minWidth: 11, minHeight: 11 },
  _hover: { backgroundColor: "gray.3", color: "gray.12" },
});

const menuPopupStyle = css({
  backgroundColor: "gray.1",
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: "gray.7",
  borderRadius: 3,
  boxShadow: "lg",
  p: 1,
  minWidth: "10rem",
  zIndex: 50,
  display: "flex",
  flexDirection: "column",
  gap: "1px",
});

const menuItemStyle = css({
  borderRadius: 2,
  px: 2,
  py: 1,
  fontSize: 2,
  color: "red.11",
  cursor: "pointer",
  outline: "none",
  "&[data-highlighted]": { backgroundColor: "red.3" },
});

type Props = {
  id: string;
};

/**
 * Page header: breadcrumbs, icon button (emoji picker), and an editable
 * title with debounced save. Writes go through the shared page mutations,
 * so the sidebar, editor cards, and search update instantly.
 */
export default function PageHeader({ id }: Props) {
  const { data, isPending, isError } = usePageDetail(id);
  const renamePage = useRenamePage();
  const setPageIcon = usePageIcon();
  const restorePage = useRestorePage();
  const { data: children } = usePageChildren(id);
  const { archive } = useArchiveFlow();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const serverTitle = data?.page.title;
  const shownTitle = draft ?? serverTitle ?? "";

  // External updates (e.g. sidebar rename) flow in when not editing.
  useEffect(() => {
    if (
      serverTitle !== undefined &&
      document.activeElement !== inputRef.current
    ) {
      setDraft(null);
    }
  }, [serverTitle]);

  // Debounced save; empty reverts instead of erroring.
  useEffect(() => {
    if (draft === null || serverTitle === undefined) return undefined;
    if (draft === serverTitle) return undefined;
    const save = debounce(() => {
      if (draft.trim().length === 0) {
        setDraft(null);
        return;
      }
      renamePage.mutate({ id, title: draft });
    }, SAVE_DEBOUNCE_MS);
    save();
    return () => {
      save.cancel();
    };
  }, [draft, serverTitle, id, renamePage]);

  if (isPending) {
    return <div className={statusStyle}>Loading…</div>;
  }
  if (isError || !data) {
    return <div className={statusStyle}>Couldn&apos;t load this page.</div>;
  }

  const { page, breadcrumb } = data;
  const hasChildren = (children ?? []).length > 0;

  const requestDelete = () => {
    if (hasChildren) {
      setConfirming(true);
    } else {
      archive({
        id: page.id,
        title: page.title,
        parentId: page.parentId,
        activeId: id,
      });
    }
  };

  return (
    <div className={headerStyle}>
      {page.archivedAt && (
        <div className={archivedStyle} role="status">
          <span>This page is archived.</span>
          <button
            type="button"
            className={restoreStyle}
            onClick={() => restorePage.mutate(page.id)}
          >
            Restore
          </button>
        </div>
      )}
      {breadcrumb.length > 0 && (
        <nav aria-label="Breadcrumbs" className={crumbsStyle}>
          {breadcrumb.map((crumb, index) => (
            <span key={crumb.id} className={crumbWrapStyle}>
              {index > 0 && <BiChevronRight aria-hidden="true" />}
              <Link
                to="/page/$pageId"
                params={{ pageId: crumb.id }}
                className={crumbStyle}
              >
                {crumb.title || "Untitled"}
              </Link>
            </span>
          ))}
        </nav>
      )}
      <div className={titleRowStyle}>
        <EmojiPicker
          open={pickerOpen}
          onOpenChange={setPickerOpen}
          onSelect={(emoji) =>
            setPageIcon.mutate({
              id,
              icon: { type: "EMOJI", value: emoji },
            })
          }
          onRemoveIcon={
            page.icon ? () => setPageIcon.mutate({ id, icon: null }) : undefined
          }
        >
          <span className={iconButtonStyle} aria-label="Change page icon">
            <PageIcon icon={page.icon} />
          </span>
        </EmojiPicker>
        <input
          ref={inputRef}
          className={titleInputStyle}
          aria-label="Page title"
          placeholder="Untitled"
          value={shownTitle}
          onChange={(event) => setDraft(event.target.value)}
        />
        <Menu.Root>
          <Menu.Trigger
            className={menuButtonStyle}
            aria-label={`Actions for ${page.title || "Untitled"}`}
          >
            <BiDotsHorizontalRounded />
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Positioner sideOffset={4} align="end">
              <Menu.Popup className={menuPopupStyle}>
                <Menu.Item className={menuItemStyle} onClick={requestDelete}>
                  Delete
                </Menu.Item>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
      </div>
      <ConfirmArchiveDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={page.title}
        hasChildren={hasChildren}
        onConfirm={() =>
          archive({
            id: page.id,
            title: page.title,
            parentId: page.parentId,
            activeId: id,
          })
        }
      />
    </div>
  );
}
