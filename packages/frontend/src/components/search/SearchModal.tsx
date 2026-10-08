import { useEffect, useMemo, useState } from "react";
import debounce from "lodash.debounce";
import { Dialog } from "@base-ui/react/dialog";
import { Link, useNavigate } from "@tanstack/react-router";
import { BiSearch } from "react-icons/bi";
import type { SearchHit } from "shared/search";
import PageIcon from "../page/PageIcon";
import { usePageDetail } from "../../hooks/usePages";
import { useSearch } from "../../hooks/useSearch";
import {
  SearchModalContext,
  useSearchModal,
} from "../../hooks/useSearchModal";
import { css } from "../../../styled-system/css";
import { sanitizeSnippet } from "./sanitizeSnippet";

const SEARCH_DEBOUNCE_MS = 250;

const backdropStyle = css({
  position: "fixed",
  inset: 0,
  backgroundColor: "black/40",
});

const popupStyle = css({
  position: "fixed",
  inset: { base: 0, md: "auto" },
  top: { base: 0, md: "12vh" },
  left: { base: 0, md: "50%" },
  transform: { base: "none", md: "translateX(-50%)" },
  width: { base: "100vw", md: "36rem" },
  maxWidth: { base: "100vw", md: "calc(100vw - 2rem)" },
  height: { base: "100dvh", md: "auto" },
  maxHeight: { base: "100dvh", md: "70vh" },
  display: "flex",
  flexDirection: "column",
  overflow: "hidden",
  backgroundColor: "gray.1",
  borderWidth: { base: "0", md: "1px" },
  borderStyle: "solid",
  borderColor: "gray.7",
  borderRadius: { base: 0, md: 3 },
  boxShadow: "lg",
  zIndex: 100,
});
const srOnlyStyle = css({
  position: "absolute",
  width: "1px",
  height: "1px",
  overflow: "hidden",
  whiteSpace: "nowrap",
});

const inputRowStyle = css({
  display: "flex",
  alignItems: "center",
  gap: 2,
  px: 3,
  py: 2,
  borderBottomWidth: "1px",
  borderBottomStyle: "solid",
  borderBottomColor: "gray.7",
  color: "gray.11",
});

const inputStyle = css({
  flex: 1,
  minWidth: 0,
  fontSize: 3,
  color: "gray.12",
  backgroundColor: "transparent",
  border: "none",
  outline: "none",
  _placeholder: { color: "gray.9" },
});

const listStyle = css({
  overflowY: "auto",
  p: 1,
  display: "flex",
  flexDirection: "column",
  gap: "1px",
});

const sectionStyle = css({
  px: 2,
  pt: 1,
  fontSize: 1,
  fontWeight: "semibold",
  color: "gray.10",
  textTransform: "uppercase",
  letterSpacing: "wide",
});

const rowStyle = css({
  display: "flex",
  alignItems: "flex-start",
  gap: 2,
  px: 2,
  py: 2,
  borderRadius: 2,
  textDecoration: "none",
  outline: "none",
  "&[data-active]": { backgroundColor: "gray.3" },
});

const rowTextStyle = css({
  flex: 1,
  minWidth: 0,
  display: "flex",
  flexDirection: "column",
  gap: 1,
});

const rowTitleStyle = css({
  fontSize: 2,
  fontWeight: "medium",
  color: "gray.12",
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});

const rowCrumbStyle = css({
  fontSize: 1,
  color: "gray.10",
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});

const rowSnippetStyle = css({
  fontSize: 2,
  color: "gray.11",
  maxHeight: "3em",
  overflow: "hidden",
  "& mark": {
    backgroundColor: "yellow.5",
    color: "gray.12",
    borderRadius: 1,
  },
});

const statusStyle = css({
  px: 3,
  py: 4,
  fontSize: 2,
  color: "gray.10",
  textAlign: "center",
});

const retryStyle = css({
  color: "blue.11",
  fontWeight: "semibold",
  cursor: "pointer",
});

function Row({
  hit,
  active,
  onNavigate,
  onHover,
}: {
  hit: SearchHit;
  active: boolean;
  onNavigate: (hit: SearchHit) => void;
  onHover: () => void;
}) {
  const { data } = usePageDetail(hit.page.id, {});
  // Breadcrumb ancestors (client-resolved; the endpoint returns parentId).
  // The detail query is cached and shared with the header/sidebar.
  const crumbs = (data?.breadcrumb ?? []).map((page) => page.title || "Untitled");

  return (
    <Link
      to="/page/$pageId"
      params={{ pageId: hit.page.id }}
      className={rowStyle}
      data-active={active || undefined}
      onClick={() => onNavigate(hit)}
      onMouseEnter={onHover}
    >
      <PageIcon icon={hit.page.icon} />
      <span className={rowTextStyle}>
        <span className={rowTitleStyle}>{hit.page.title || "Untitled"}</span>
        {crumbs.length > 0 && (
          <span className={rowCrumbStyle}>{crumbs.join(" / ")}</span>
        )}
        {hit.snippets.slice(0, 1).map((snippet, index) => (
          <span
            key={index}
            className={rowSnippetStyle}
            dangerouslySetInnerHTML={{ __html: sanitizeSnippet(snippet) }}
          />
        ))}
      </span>
    </Link>
  );
}

function SearchDialog() {
  const { isOpen, setOpen } = useSearchModal();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const save = debounce(() => setDebounced(query), SEARCH_DEBOUNCE_MS);
    save();
    return () => {
      save.cancel();
    };
  }, [query]);

  const { data, isPending, isError, refetch } = useSearch(debounced, {
    enabled: isOpen,
  });
  const hits = useMemo(() => data ?? [], [data]);

  const go = (hit: SearchHit) => {
    setOpen(false);
    void navigate({
      to: "/page/$pageId",
      params: { pageId: hit.page.id },
    });
  };

  return (
    <Dialog.Root open={isOpen} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Backdrop className={backdropStyle} />
        <Dialog.Popup
          className={popupStyle}
          // Notch/status-bar insets on full-screen mobile (§3.7 exception).
          style={{
            paddingTop: "env(safe-area-inset-top)",
            paddingBottom: "env(safe-area-inset-bottom)",
          }}
          aria-label="Search"
        >
          <Dialog.Title className={srOnlyStyle}>Search pages</Dialog.Title>
          <div className={inputRowStyle}>
            <BiSearch aria-hidden="true" />
            <input
              // eslint-disable-next-line jsx-a11y/no-autofocus
              autoFocus
              className={inputStyle}
              aria-label="Search pages"
              placeholder="Search pages…"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActiveIndex(0);
              }}
              onKeyDown={(event) => {
                if (hits.length === 0) return;
                if (event.key === "ArrowDown") {
                  event.preventDefault();
                  setActiveIndex((index) => (index + 1) % hits.length);
                } else if (event.key === "ArrowUp") {
                  event.preventDefault();
                  setActiveIndex(
                    (index) => (index - 1 + hits.length) % hits.length,
                  );
                } else if (event.key === "Enter") {
                  event.preventDefault();
                  const hit = hits[activeIndex];
                  if (hit) go(hit);
                }
              }}
            />
          </div>
          <div className={listStyle}>
            {isPending && <div className={statusStyle}>Searching…</div>}
            {!isPending && isError && (
              <div className={statusStyle}>
                Search failed.{" "}
                <button
                  type="button"
                  className={retryStyle}
                  onClick={() => refetch()}
                >
                  Retry
                </button>
              </div>
            )}
            {!isPending && !isError && hits.length === 0 && debounced !== "" && (
              <div className={statusStyle}>No results.</div>
            )}
            {!isPending && !isError && hits.length === 0 && debounced === "" && (
              <div className={statusStyle}>No pages yet.</div>
            )}
            {!isPending && !isError && hits.length > 0 && (
              <>
                <div className={sectionStyle} role="presentation">
                  {debounced === "" ? "Recent" : "Results"}
                </div>
                {hits.map((hit, index) => (
                  <Row
                    key={hit.page.id}
                    hit={hit}
                    active={index === activeIndex}
                    onNavigate={go}
                    onHover={() => setActiveIndex(index)}
                  />
                ))}
              </>
            )}
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/**
 * Global search modal: Cmd/Ctrl+K handling, open state, and the dialog.
 * Mount once in `Layout` (above the router content) so the shortcut works
 * everywhere; open from anywhere via `useSearchModal()`.
 */
export default function SearchModalProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isOpen, setOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();
        setOpen(true);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <SearchModalContext.Provider
      value={{
        openSearch: () => setOpen(true),
        closeSearch: () => setOpen(false),
        isOpen,
        setOpen,
      }}
    >
      {children}
      <SearchDialog />
    </SearchModalContext.Provider>
  );
}
