/**
 * Plain-text projection of serialized Lexical JSON (PLAN §3.6, D4).
 * Written to `Block.searchableText` on every block upsert; basis for FTS.
 *
 * Rules:
 * - objects with a string `text` field (text, code-highlight, …) → that text
 * - `{ type: "linebreak" }` → `"\n"` (keeps code lines apart)
 * - elements (objects without a string `text`) act as block separators:
 *   their content lands on its own line(s) — except known inline
 *   containers (`link`, `autolink`), which flow with surrounding text
 * - inline runs (adjacent text nodes, links, …) concatenate directly
 * - anything else (decorators like `child_page`, unknown nodes, null,
 *   missing `children`) → `""`
 * - a bare string is parsed as JSON first; unparseable strings → `""`
 */
export function extractPlainText(node: unknown): string {
  if (typeof node === "string") {
    return extractFromParsed(parseLenient(node));
  }
  return extractFromParsed(node);
}

function parseLenient(input: string): unknown {
  try {
    return JSON.parse(input) as unknown;
  } catch {
    return undefined;
  }
}

function extractFromParsed(node: unknown): string {
  if (node === null || node === undefined) return "";
  if (typeof node === "string") return node;
  if (typeof node !== "object" || Array.isArray(node)) {
    return Array.isArray(node) ? joinParts(node) : "";
  }
  const record = node as Record<string, unknown>;
  if (typeof record["text"] === "string") return record["text"];
  if (record["type"] === "linebreak") return "\n";
  if (!Array.isArray(record["children"])) return "";
  return joinParts(record["children"]);
}

/** Element nodes (no string `text`, except linebreaks handled above). */
function isElementNode(node: unknown): boolean {
  if (node === null || typeof node !== "object" || Array.isArray(node)) {
    return false;
  }
  const record = node as Record<string, unknown>;
  if (typeof record["text"] === "string") return false;
  if (record["type"] === "linebreak") return false;
  // Inline containers (links) flow with surrounding text; every other
  // element is a block-level separator (paragraphs, headings, quotes, …).
  if (INLINE_CONTAINER_TYPES.has(record["type"] as string)) return false;
  return true;
}

/** Lexical element types that are inline content, not blocks. */
const INLINE_CONTAINER_TYPES: ReadonlySet<string> = new Set([
  "link",
  "autolink",
]);

function joinParts(children: unknown[]): string {
  const parts: string[] = [];
  let inline = "";
  const flushInline = () => {
    if (inline !== "") {
      parts.push(inline);
      inline = "";
    }
  };
  for (const child of children) {
    if (isElementNode(child)) {
      flushInline();
      const text = extractFromParsed(child);
      if (text !== "") parts.push(text);
    } else {
      inline += extractFromParsed(child);
    }
  }
  flushInline();
  return parts.join("\n");
}
