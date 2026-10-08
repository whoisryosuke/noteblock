import {
  ElementNode,
  type NodeKey,
  type SerializedElementNode,
  type Spread,
} from "lexical";
import type { ElementTransformer } from "@lexical/markdown";
import { css } from "../../../../styled-system/css";
import {
  createBlockId,
  exportChildrenJSON,
  getBlockId,
  readBlockId,
  stampBlockJSON,
} from "./block";

export const CALLOUT_VARIANTS = ["info", "tip", "warning", "danger"] as const;
export type CalloutVariant = (typeof CALLOUT_VARIANTS)[number];

const DEFAULT_VARIANT: CalloutVariant = "info";

const DEFAULT_EMOJI: Record<CalloutVariant, string> = {
  info: "ℹ️",
  tip: "💡",
  warning: "⚠️",
  danger: "🚨",
};

const calloutStyle = css({
  display: "flex",
  gap: 2,
  p: 3,
  borderRadius: 3,
  borderWidth: "1px",
  borderStyle: "solid",
});

const variantStyles: Record<CalloutVariant, string> = {
  info: css({ backgroundColor: "blue.3", borderColor: "blue.7" }),
  tip: css({ backgroundColor: "amber.3", borderColor: "amber.7" }),
  warning: css({ backgroundColor: "orange.3", borderColor: "orange.7" }),
  danger: css({ backgroundColor: "red.3", borderColor: "red.7" }),
};

const iconButtonStyle = css({
  flexShrink: 0,
  width: 6,
  height: 6,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontSize: 4,
  borderRadius: 2,
  cursor: "pointer",
  userSelect: "none",
  color: "gray.12",
  _hover: { backgroundColor: "gray.4" },
});

export type SerializedCalloutNode = Spread<
  { blockId: string; variant: CalloutVariant; emoji: string | null },
  SerializedElementNode
>;

/** Cycle order for the icon toggle control (plugin). */
export function nextCalloutVariant(variant: CalloutVariant): CalloutVariant {
  const index = CALLOUT_VARIANTS.indexOf(variant);
  return CALLOUT_VARIANTS[(index + 1) % CALLOUT_VARIANTS.length];
}

export function isCalloutVariant(value: unknown): value is CalloutVariant {
  return (
    typeof value === "string" &&
    (CALLOUT_VARIANTS as readonly string[]).includes(value)
  );
}

export function $createCalloutNode(
  variant: CalloutVariant = DEFAULT_VARIANT,
  emoji: string | null = null,
): CustomCalloutNode {
  return new CustomCalloutNode(variant, emoji);
}

/**
 * Callout (aside) block: editable inline content plus a variant and an
 * optional emoji. No stock base class — extends `ElementNode` directly.
 * Visually distinct from Quote (tinted background + icon area).
 *
 * Interaction: `createDOM` renders an icon button (`data-callout-toggle`)
 * handled by the toggle plugin (cycles variant, preserves emoji). Emoji
 * editing UI lands with the block menu (P4.2); the data path (field,
 * helpers, persistence) lands here.
 */
export class CustomCalloutNode extends ElementNode {
  __blockId: string;
  __variant: CalloutVariant;
  __emoji: string | null;

  static getType(): string {
    return "custom-callout";
  }

  static clone(node: CustomCalloutNode): CustomCalloutNode {
    // Key preservation is contractual (Lexical verifies it in dev).
    const next = new CustomCalloutNode(
      node.__variant,
      node.__emoji,
      node.__blockId,
      node.getKey(),
    );
    return next;
  }

  constructor(
    variant: CalloutVariant = DEFAULT_VARIANT,
    emoji: string | null = null,
    blockId?: string,
    key?: NodeKey,
  ) {
    super(key);
    this.__variant = variant;
    this.__emoji = emoji;
    this.__blockId = createBlockId(blockId);
  }

  getBlockId(): string {
    return getBlockId(this.getLatest()) ?? createBlockId();
  }

  getVariant(): CalloutVariant {
    return this.getLatest().__variant;
  }

  setVariant(variant: CalloutVariant): this {
    const self = this.getWritable();
    self.__variant = variant;
    return self;
  }

  getEmoji(): string | null {
    return this.getLatest().__emoji;
  }

  setEmoji(emoji: string | null): this {
    const self = this.getWritable();
    self.__emoji = emoji;
    return self;
  }

  createDOM(): HTMLElement {
    const variant = this.__variant;
    const wrapper = document.createElement("div");
    wrapper.setAttribute("data-callout", variant);
    wrapper.className = `${calloutStyle} ${variantStyles[variant]}`;

    const icon = document.createElement("button");
    icon.type = "button";
    icon.setAttribute("data-callout-toggle", "true");
    icon.setAttribute("contenteditable", "false");
    icon.setAttribute("spellcheck", "false");
    icon.setAttribute("aria-label", `Callout variant: ${variant}. Activate to change.`);
    icon.className = iconButtonStyle;
    icon.textContent = this.__emoji ?? DEFAULT_EMOJI[variant];
    wrapper.append(icon);

    return wrapper;
  }

  updateDOM(prevNode: this): boolean {
    return (
      prevNode.__variant !== this.__variant ||
      prevNode.__emoji !== this.__emoji
    );
  }

  exportJSON(): SerializedCalloutNode {
    const base = super.exportJSON() as SerializedCalloutNode;
    const stamped = stampBlockJSON(base, "custom-callout", this.getBlockId());
    stamped.variant = this.getVariant();
    stamped.emoji = this.getEmoji();
    return stamped;
  }

  exportBlock(): SerializedCalloutNode {
    const json = this.exportJSON();
    json.children = exportChildrenJSON(this);
    return json;
  }

  static importJSON(serialized: SerializedCalloutNode): CustomCalloutNode {
    const node = new CustomCalloutNode(
      isCalloutVariant(serialized.variant)
        ? serialized.variant
        : DEFAULT_VARIANT,
      typeof serialized.emoji === "string" ? serialized.emoji : null,
      readBlockId(serialized),
    );
    node.setFormat(serialized.format);
    node.setIndent(serialized.indent);
    node.setDirection(serialized.direction);
    // Children are appended by Lexical's parser after this returns.
    return node;
  }
}

/**
 * `> [!note] ` (info alias), `> [!tip] `, `> [!warning] `, `> [!danger] `.
 * Export mirrors it (`note` for info), so markdown round-trips.
 *
 * Declared after the class: `dependencies` evaluates at module load and
 * would hit the class TDZ above it.
 */
export const CALLOUT_MARKDOWN: ElementTransformer = {
  dependencies: [CustomCalloutNode],
  export: (node, exportChildren) => {
    if (!(node instanceof CustomCalloutNode)) return null;
    const variant = node.getVariant();
    const label = variant === "info" ? "note" : variant;
    return `> [!${label}] ${exportChildren(node)}`;
  },
  regExp: /^>\s\[!(note|info|tip|warning|danger)\]\s/,
  replace: (parentNode, children, match, isImport) => {
    const raw = match[1].toLowerCase();
    const variant: CalloutVariant =
      raw === "note" || !isCalloutVariant(raw) ? "info" : raw;
    const node = $createCalloutNode(variant);
    node.append(...children);
    parentNode.replace(node);
    if (!isImport) {
      node.select(0, 0);
    }
  },
  type: "element",
};

export const CALLOUT_TOGGLE_SELECTOR = "[data-callout-toggle]";
