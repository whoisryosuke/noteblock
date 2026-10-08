// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LexicalComposer } from "@lexical/react/LexicalComposer";
import { ContentEditable } from "@lexical/react/LexicalContentEditable";
import { LexicalErrorBoundary } from "@lexical/react/LexicalErrorBoundary";
import { RichTextPlugin } from "@lexical/react/LexicalRichTextPlugin";
import {
  $createTextNode,
  $getRoot,
  createEditor,
  type LexicalEditor,
  type SerializedLexicalNode,
} from "lexical";
import { cleanup, render, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { blocksService } from "../../../services/api/block";
import { CustomCalloutNode } from "../nodes/CalloutNode";
import { CustomChildPageNode } from "../nodes/ChildPageNode";
import { CustomCodeNode, codeNodeConfig } from "../nodes/CodeNode";
import {
  CustomHeading1Node,
  CustomHeading2Node,
  headingNodeConfig,
} from "../nodes/HeadingNode";
import {
  CustomParagraphNode,
  paragraphNodeConfig,
} from "../nodes/ParagraphNode";
import { CustomQuoteNode, quoteNodeConfig } from "../nodes/QuoteNode";
import HydratePlugin from "./HydratePlugin";

vi.mock("../../../services/api/block", () => ({
  blocksService: {
    upsert: vi.fn(),
    remove: vi.fn(),
    findByPage: vi.fn(),
  },
}));

vi.mock("../../../hooks/usePages", () => ({
  usePageDetail: () => ({
    data: {
      page: { id: "child-1", title: "Child", icon: null },
      breadcrumb: [],
    },
    isPending: false,
    isError: false,
  }),
}));

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: ReactNode }) => <span>{children}</span>,
  useNavigate: () => vi.fn(),
  useParams: () => ({}),
}));

const findByPageMock = vi.mocked(blocksService.findByPage);

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const NODES = [
  CustomParagraphNode,
  paragraphNodeConfig,
  CustomHeading1Node,
  CustomHeading2Node,
  headingNodeConfig,
  CustomQuoteNode,
  quoteNodeConfig,
  CustomCalloutNode,
  CustomCodeNode,
  codeNodeConfig,
  CustomChildPageNode,
] as const;

type StoredBlock = {
  id: string;
  order: string;
  content: SerializedLexicalNode;
};

/** Stored JSON for one of each block type, built by the real export path. */
function buildStoredBlocks(): StoredBlock[] {
  const source = createEditor({
    namespace: "hydrate-source",
    nodes: [...NODES],
    onError: (error) => {
      throw error;
    },
  });
  const out: StoredBlock[] = [];
  source.update(
    () => {
      const root = $getRoot();
      const para = new CustomParagraphNode("b-para");
      para.append($createTextNode("hello"));
      const h1 = new CustomHeading1Node("b-h1");
      h1.append($createTextNode("title"));
      const h2 = new CustomHeading2Node("b-h2");
      h2.append($createTextNode("subtitle"));
      const quote = new CustomQuoteNode("b-quote");
      quote.append($createTextNode("cited"));
      const callout = new CustomCalloutNode("warning", null, "b-callout");
      callout.append($createTextNode("watch out"));
      const code = new CustomCodeNode("ts", "b-code");
      const child = new CustomChildPageNode("child-1", "b-child");
      root.append(para, h1, h2, quote, callout, code, child);
      for (const node of root.getChildren()) {
        const json = (
          node as unknown as {
            exportBlock: () => SerializedLexicalNode;
          }
        ).exportBlock();
        const blockId = (json as unknown as { blockId: string }).blockId;
        out.push({ id: blockId, order: "a0", content: json });
      }
    },
    { discrete: true },
  );
  const orders = ["a0", "a1", "a2", "a3", "a4", "a4l", "a5"];
  return out.map((block, index) => ({ ...block, order: orders[index] ?? "a9" }));
}

function Capture({ onEditor }: { onEditor: (editor: LexicalEditor) => void }) {
  const [editor] = useLexicalComposerContext();
  onEditor(editor);
  return null;
}

function mount(pageId: string, orderMap: Map<string, string>) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  let editor!: LexicalEditor;
  render(
    <QueryClientProvider client={client}>
      <LexicalComposer
        initialConfig={{
          namespace: "hydrate-spec",
          nodes: [...NODES],
          onError: (error) => {
            throw error;
          },
        }}
      >
        <RichTextPlugin
          contentEditable={<ContentEditable />}
          ErrorBoundary={LexicalErrorBoundary}
        />
        <HydratePlugin
          pageId={pageId}
          orderMapRef={{ current: orderMap }}
        />
        <Capture onEditor={(e) => (editor = e)} />
      </LexicalComposer>
    </QueryClientProvider>,
  );
  return {
    get editor() {
      return editor;
    },
  };
}

describe("HydratePlugin reload round-trip", () => {
  it("restores one of each block type in order with ids intact", async () => {
    const stored = buildStoredBlocks();
    // Scramble storage order: hydration must sort by `order`.
    findByPageMock.mockResolvedValue(
      [stored[4], stored[0], stored[6], stored[2], stored[1], stored[5], stored[3]].map(
        (block) => ({ ...block }) as never,
      ),
    );
    const orderMap = new Map<string, string>();
    const { editor } = mount("page-1", orderMap);

    await waitFor(() => {
      let count = 0;
      editor.read(() => {
        count = $getRoot().getChildrenSize();
      });
      expect(count).toBe(7);
    });

    editor.read(() => {
      const children = $getRoot().getChildren();
      expect(children.map((child) => child.getType())).toEqual([
        "custom-paragraph",
        "custom-heading-1",
        "custom-heading-2",
        "custom-quote",
        "custom-callout",
        "custom-code",
        "custom-child-page",
      ]);
      expect($getRoot().getTextContent()).toContain("hello");
      expect($getRoot().getTextContent()).toContain("watch out");
    });
    expect([...orderMap.entries()]).toEqual([
      ["b-para", "a0"],
      ["b-h1", "a1"],
      ["b-h2", "a2"],
      ["b-quote", "a3"],
      ["b-callout", "a4"],
      ["b-code", "a4l"],
      ["b-child", "a5"],
    ]);
    expect(findByPageMock).toHaveBeenCalledWith("page-1");
  });

  it("skips unknown block types without priming them", async () => {
    findByPageMock.mockResolvedValue([
      {
        id: "legacy-1",
        order: "a0",
        content: { type: "paragraph", version: 1, children: [] },
      },
      {
        id: "kept-1",
        order: "a1",
        content: {
          type: "custom-paragraph",
          version: 1,
          blockId: "kept-1",
          children: [],
        },
      },
    ] as never);
    const orderMap = new Map<string, string>();
    const { editor } = mount("page-2", orderMap);

    await waitFor(() => {
      let count = -1;
      editor.read(() => {
        count = $getRoot().getChildrenSize();
      });
      // RichText starts with one empty paragraph; the kept block joins it.
      expect(count).toBeGreaterThanOrEqual(1);
    });

    // The legacy block is neither loaded nor primed (P1.4: never deleted).
    expect(orderMap.has("legacy-1")).toBe(false);
    expect(orderMap.get("kept-1")).toBe("a1");
  });

  it("handles empty pages", async () => {
    findByPageMock.mockResolvedValue([]);
    const orderMap = new Map<string, string>();
    mount("page-3", orderMap);
    await waitFor(() => {
      expect(findByPageMock).toHaveBeenCalledWith("page-3");
    });
    expect(orderMap.size).toBe(0);
  });
});
