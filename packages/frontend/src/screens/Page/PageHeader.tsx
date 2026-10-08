import { useEffect, useRef, useState } from "react";
import debounce from "lodash.debounce";
import { BiChevronRight } from "react-icons/bi";
import { Link } from "@tanstack/react-router";
import PageIcon from "../../components/page/PageIcon";
import EmojiPicker from "../../components/page/EmojiPicker";
import {
  usePageDetail,
  usePageIcon,
  useRenamePage,
} from "../../hooks/usePages";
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
  const [pickerOpen, setPickerOpen] = useState(false);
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

  return (
    <div className={headerStyle}>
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
      </div>
    </div>
  );
}
