// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Menu } from "@base-ui/react/menu";
import {
  $createTextNode,
  $getNodeByKey,
  $getRoot,
  $getSelection,
  $isDecoratorNode,
  $isElementNode,
  $isNodeSelection,
  $isRangeSelection,
  createEditor,
  type LexicalEditor,
  type NodeKey,
} from "lexical";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CustomCalloutNode } from "../nodes/CalloutNode";
import { CustomChildPageNode } from "../nodes/ChildPageNode";
import { CustomCodeNode, codeNodeConfig } from "../nodes/CodeNode";
import {
  CustomHeading1Node,
  headingNodeConfig,
} from "../nodes/HeadingNode";
import {
  CustomParagraphNode,
  paragraphNodeConfig,
} from "../nodes/ParagraphNode";
import { CustomQuoteNode, quoteNodeConfig } from "../nodes/QuoteNode";
import {
  BlockHandleButtons,
} from "./BlockHandlePlugin";
import {
  hideHandle,
  insertParagraphBelow,
  positionHandle,
  readAnchoredBlockKey,
  selectBlock,
} from "./blockHandle";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function createTestEditor(): LexicalEditor {
  return createEditor({
    namespace: "block-handle-spec",
    nodes: [
      CustomParagraphNode,
      paragraphNodeConfig,
      CustomHeading1Node,
      headingNodeConfig,
      CustomQuoteNode,
      quoteNodeConfig,
      CustomCalloutNode,
      CustomCodeNode,
      codeNodeConfig,
      CustomChildPageNode,
    ],
    onError: (error) => {
      throw error;
    },
  });
}

function rect(top: number, height: number): DOMRect {
  return {
    top,
    bottom: top + height,
    left: 0,
    right: 100,
    width: 100,
    height,
    x: 0,
    y: top,
    toJSON: () => ({}),
  } as DOMRect;
}

function stubRects(blockTop: number, blockHeight: number, handleHeight: number) {
  const block = document.createElement("div");
  const handle = document.createElement("div");
  const anchor = document.createElement("div");
  document.body.append(block, handle, anchor);
  vi.spyOn(block, "getBoundingClientRect").mockReturnValue(
    rect(blockTop, blockHeight),
  );
  vi.spyOn(handle, "getBoundingClientRect").mockReturnValue(
    rect(0, handleHeight),
  );
  vi.spyOn(anchor, "getBoundingClientRect").mockReturnValue(rect(50, 1000));
  return { block, handle, anchor };
}

describe("positionHandle", () => {
  it("centers the handle on the first line, offset from the anchor", () => {
    const { block, handle, anchor } = stubRects(100, 60, 28);
    vi.spyOn(window, "getComputedStyle").mockReturnValue({
      lineHeight: "24px",
    } as CSSStyleDeclaration);

    positionHandle(block, handle, anchor);

    // top = 100 + (24 - 28) / 2 - 50 + 0 = 48
    expect(handle.style.display).toBe("flex");
    expect(handle.style.opacity).toBe("1");
    expect(handle.style.transform).toBe("translate(4px, 48px)");
  });

  it("falls back to full block height when line-height is not numeric", () => {
    const { block, handle, anchor } = stubRects(100, 60, 28);
    vi.spyOn(window, "getComputedStyle").mockReturnValue({
      lineHeight: "normal",
    } as CSSStyleDeclaration);

    positionHandle(block, handle, anchor);

    // top = 100 + (60 - 28) / 2 - 50 = 66
    expect(handle.style.transform).toBe("translate(4px, 66px)");
  });

  it("hideHandle hides the handle", () => {
    const { handle } = stubRects(0, 0, 0);
    handle.style.display = "flex";
    hideHandle(handle);
    expect(handle.style.display).toBe("none");
  });
});

describe("readAnchoredBlockKey", () => {
  it("resolves top-level blocks and climbs out of nested content", async () => {
    const editor = createTestEditor();
    const rootEl = document.createElement("div");
    document.body.appendChild(rootEl);
    editor.setRootElement(rootEl);
    let quoteKey = "";
    editor.update(() => {
      const para = new CustomParagraphNode("b1");
      para.append($createTextNode("hello"));
      const quote = new CustomQuoteNode("q1");
      const inner = $createTextNode("quoted");
      const innerPara = new CustomParagraphNode("inner");
      innerPara.append(inner);
      quote.append(innerPara);
      $getRoot().append(para, quote);
      quoteKey = quote.getKey();
    });
    // Let Lexical commit to the DOM.
    await new Promise((resolve) => setTimeout(resolve, 0));

    const blocks = rootEl.children;
    expect(blocks.length).toBe(2);
    const paraKey = readAnchoredBlockKey(editor, blocks[0]);
    expect(paraKey).not.toBeNull();
    editor.read(() => {
      expect($getNodeByKey(paraKey as NodeKey)?.getType()).toBe(
        "custom-paragraph",
      );
    });

    // Nested text inside the quote climbs to the quote block.
    const quoteEl = rootEl.children[1];
    const innerText = quoteEl.querySelector("span");
    expect(innerText).not.toBeNull();
    expect(readAnchoredBlockKey(editor, innerText as Node)).toBe(quoteKey);

    editor.setRootElement(null);
    rootEl.remove();
  });

  it("returns null for the root element and foreign nodes", () => {
    const editor = createTestEditor();
    const rootEl = document.createElement("div");
    document.body.appendChild(rootEl);
    editor.setRootElement(rootEl);

    expect(readAnchoredBlockKey(editor, rootEl)).toBeNull();
    expect(readAnchoredBlockKey(editor, document.createElement("div"))).toBeNull();

    editor.setRootElement(null);
    rootEl.remove();
  });
});

describe("insertParagraphBelow", () => {
  it("inserts an empty paragraph below a top-level block and selects it", () => {
    const editor = createTestEditor();
    let firstKey = "";
    editor.update(() => {
      const first = new CustomParagraphNode("first");
      first.append($createTextNode("one"));
      $getRoot().append(first);
      firstKey = first.getKey();
    });

    const newKey = insertParagraphBelow(editor, firstKey);

    expect(newKey).not.toBeNull();
    editor.read(() => {
      const root = $getRoot();
      expect(root.getChildrenSize()).toBe(2);
      const second = root.getLastChild();
      expect(second?.getType()).toBe("custom-paragraph");
      expect(second?.getTextContent()).toBe("");
      expect(second?.getKey()).toBe(newKey);
      const selection = $getSelection();
      expect($isRangeSelection(selection)).toBe(true);
    });
  });

  it("works below every block type (heading, quote, callout, code, child page)", () => {
    const editor = createTestEditor();
    const keys: NodeKey[] = [];
    editor.update(() => {
      const root = $getRoot();
      const blocks = [
        new CustomHeading1Node("h1"),
        new CustomQuoteNode("q"),
        new CustomCalloutNode("info", null, "c"),
        new CustomCodeNode(undefined, "code"),
        new CustomChildPageNode("page-1", "child"),
      ];
      for (const block of blocks) {
        if ($isElementNode(block) || $isDecoratorNode(block)) {
          root.append(block);
          keys.push(block.getKey());
        }
      }
    });

    for (const key of keys) {
      expect(insertParagraphBelow(editor, key)).not.toBeNull();
    }
    editor.read(() => {
      // 5 originals + 5 inserted paragraphs.
      expect($getRoot().getChildrenSize()).toBe(10);
    });
  });

  it("refuses unknown keys, the root, and nested blocks", () => {
    const editor = createTestEditor();
    let innerKey = "";
    let rootKey = "";
    editor.update(() => {
      const quote = new CustomQuoteNode("q1");
      const inner = new CustomParagraphNode("inner");
      quote.append(inner);
      $getRoot().append(quote);
      innerKey = inner.getKey();
      rootKey = $getRoot().getKey();
    });

    expect(insertParagraphBelow(editor, "missing")).toBeNull();
    expect(insertParagraphBelow(editor, rootKey)).toBeNull();
    expect(insertParagraphBelow(editor, innerKey)).toBeNull();
    editor.read(() => {
      expect($getRoot().getChildrenSize()).toBe(1);
    });
  });
});

describe("selectBlock", () => {
  it("moves the selection to the block", () => {
    const editor = createTestEditor();
    let key = "";
    editor.update(() => {
      const para = new CustomParagraphNode("p1");
      para.append($createTextNode("text"));
      $getRoot().append(para);
      key = para.getKey();
    });

    expect(selectBlock(editor, key)).toBe(true);
    editor.read(() => {
      const selection = $getSelection();
      expect($isRangeSelection(selection)).toBe(true);
      if ($isRangeSelection(selection)) {
        expect(selection.anchor.key).toBe(key);
      }
    });
  });

  it("selects decorator blocks with a node selection", () => {
    const editor = createTestEditor();
    let key = "";
    editor.update(() => {
      const child = new CustomChildPageNode("page-9", "child-9");
      $getRoot().append(child);
      key = child.getKey();
    });

    expect(selectBlock(editor, key)).toBe(true);
    editor.read(() => {
      const selection = $getSelection();
      expect($isNodeSelection(selection)).toBe(true);
      if ($isNodeSelection(selection)) {
        expect(selection.has(key)).toBe(true);
      }
    });
  });

  it("returns false for unknown keys and the root", () => {
    const editor = createTestEditor();
    let rootKey = "";
    editor.read(() => {
      rootKey = $getRoot().getKey();
    });
    expect(selectBlock(editor, "missing")).toBe(false);
    expect(selectBlock(editor, rootKey)).toBe(false);
  });
});

describe("BlockHandleButtons", () => {
  it("fires insert and menu callbacks with the anchored key", async () => {
    const user = userEvent.setup();
    const onInsertBelow = vi.fn();
    const onOpenMenu = vi.fn();
    render(
      <Menu.Root>
        <BlockHandleButtons
          blockKey="k1"
          onInsertBelow={onInsertBelow}
          onOpenMenu={onOpenMenu}
        />
      </Menu.Root>,
    );

    await user.click(screen.getByRole("button", { name: "Insert block below" }));
    expect(onInsertBelow).toHaveBeenCalledWith("k1");
    await user.click(screen.getByRole("button", { name: "Open block menu" }));
    expect(onOpenMenu).toHaveBeenCalledWith("k1");
  });

  it("is a no-op without an anchored block", async () => {
    const user = userEvent.setup();
    const onInsertBelow = vi.fn();
    const onOpenMenu = vi.fn();
    render(
      <Menu.Root>
        <BlockHandleButtons
          blockKey={null}
          onInsertBelow={onInsertBelow}
          onOpenMenu={onOpenMenu}
        />
      </Menu.Root>,
    );

    await user.click(screen.getByRole("button", { name: "Insert block below" }));
    await user.click(screen.getByRole("button", { name: "Open block menu" }));
    expect(onInsertBelow).not.toHaveBeenCalled();
    expect(onOpenMenu).not.toHaveBeenCalled();
  });
});
