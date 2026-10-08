import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import type { PageSummary } from "shared/pages";
import { pagesService } from "../../services/api/page";
import { onPageChange } from "../../services/api/pageEvents";
import { css } from "../../../styled-system/css";

const linkStyle = css({
  display: "flex",
  alignItems: "center",
  gap: 2,
  p: 2,
  borderRadius: 3,
  color: "gray.12",
  textDecoration: "none",
  _hover: { backgroundColor: "gray.3" },
});

const iconStyle = css({
  flexShrink: 0,
  width: 5,
  height: 5,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontSize: 3,
  color: "gray.11",
});

const titleStyle = css({
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
  fontWeight: "medium",
});

const FALLBACK_ICON = "📄";

type Props = {
  childPageId: string;
};

/**
 * Rendered inside `CustomChildPageNode`'s decorator: the child icon +
 * title as a link to its route. Fetches on mount and re-fetches whenever
 * the page changes elsewhere (rename/icon/archive via the page bus —
 * TanStack Query takes over in P3.1).
 */
export default function ChildPageBlock({ childPageId }: Props) {
  const [page, setPage] = useState<PageSummary | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const detail = await pagesService.findOne(childPageId);
        if (!cancelled) setPage(detail?.page ?? null);
      } catch (error) {
        if (!cancelled) console.error("Failed to load child page", error);
      }
    };
    load();
    const unsubscribe = onPageChange((changedId) => {
      if (changedId === childPageId) load();
    });
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [childPageId]);

  if (!page) {
    return (
      <div className={linkStyle} aria-busy="true">
        <span className={iconStyle}>{FALLBACK_ICON}</span>
        <span className={titleStyle}>Loading…</span>
      </div>
    );
  }

  return (
    <Link
      to="/page/$pageId"
      params={{ pageId: page.id }}
      className={linkStyle}
    >
      <span className={iconStyle}>{page.icon?.value ?? FALLBACK_ICON}</span>
      <span className={titleStyle}>{page.title || "Untitled"}</span>
    </Link>
  );
}
