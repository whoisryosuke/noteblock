import { Link } from "@tanstack/react-router";
import { usePageDetail } from "../../hooks/usePages";
import PageIcon from "../page/PageIcon";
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

type Props = {
  childPageId: string;
};

/**
 * Rendered inside `CustomChildPageNode`'s decorator: the child icon +
 * title as a link to its route. Reads from the shared page query cache,
 * so sidebar/header mutations (rename, icon, archive) update embedded
 * cards instantly.
 */
export default function ChildPageBlock({ childPageId }: Props) {
  const { data, isPending } = usePageDetail(childPageId);
  const page = data?.page ?? null;

  if (isPending || !page) {
    return (
      <div className={linkStyle} aria-busy="true">
        <span className={iconStyle}>
          <PageIcon icon={null} />
        </span>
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
      <span className={iconStyle}>
        <PageIcon icon={page.icon} />
      </span>
      <span className={titleStyle}>{page.title || "Untitled"}</span>
    </Link>
  );
}
