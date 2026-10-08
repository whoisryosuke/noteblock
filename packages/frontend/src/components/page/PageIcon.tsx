import type { PageIcon as PageIconData } from "shared/pages";
import { css } from "../../../styled-system/css";

const iconStyle = css({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  color: "gray.12",
  userSelect: "none",
});

const FALLBACK_GLYPH = "📄";

type Props = {
  icon: PageIconData;
  className?: string;
  label?: string;
};

/**
 * Renders a page icon by `iconType` (single place to extend when IMAGE
 * icons land — §3.2). Pages without an icon get a fallback glyph.
 */
export default function PageIcon({ icon, className, label }: Props) {
  if (!icon) {
    return (
      <span className={className ?? iconStyle} aria-hidden="true">
        {FALLBACK_GLYPH}
      </span>
    );
  }

  switch (icon.type) {
    case "EMOJI":
      return (
        <span
          className={className ?? iconStyle}
          role="img"
          aria-label={label ?? "Page icon"}
        >
          {icon.value}
        </span>
      );
    default: {
      // Exhaustiveness guard: adding an icon type without a branch fails here.
      const _exhaustive: never = icon.type;
      void _exhaustive;
      return (
        <span className={className ?? iconStyle} aria-hidden="true">
          {FALLBACK_GLYPH}
        </span>
      );
    }
  }
}
