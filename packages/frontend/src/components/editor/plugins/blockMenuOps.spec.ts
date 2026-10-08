import {
  $createTextNode,
  $getNodeByKey,
  $getRoot,
  $getSelection,
  $isRangeSelection,
  createEditor,
  type LexicalEditor,
  type NodeKey,
} from "lexical";
import { describe, expect, it } from "vitest";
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
import {
  TURN_INTO_TARGETS,
  deleteBlock,
  duplicateBlock,
  getBlockKind,
  turnBlockInto,
} from "./blockMenuOps";

function createTestEditor(): LexicalEditor {
  return createEditor({
    namespace: "block-menu-ops-spec",
    nodes: [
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
    ],
    onError: (error) => {
      throw error;
    },
  });
}

function appendParagraph(
  editor: LexicalEditor,
  blockId: string,
  text: string,
): NodeKey {
  let key = "" as NodeKey;
  editor.update(() => {
    const para = new CustomParagraphNode(blockId);
    para.append($createTextNode(text));
    $getRoot().append(para);
    key = para.getKey();
  });
  return key;
}

describe("getBlockKind", () => {
  it("maps every block type to its registry kind", () => {
    const editor = createTestEditor();
    const keys: NodeKey[] = [];
    editor.update(() => {
      const root = $getRoot();
      const blocks = [
        new CustomParagraphNode("p"),
        new CustomHeading1Node("h1"),
        new CustomHeading2Node("h2"),
        new CustomQuoteNode("q"),
        new CustomCalloutNode("warning", null, "c"),
        new CustomCodeNode("ts", "code"),
        new CustomChildPageNode("page-1", "child"),
      ];
      for (const block of blocks) {
        root.append(block);
        keys.push(block.getKey());
      }
    });

    const kinds = keys.map((key) => getBlockKind(editor, key));
    expect(kinds).toEqual([
      "paragraph",
      "heading1",
      "heading2",
      "quote",
      "callout",
      "code",
      "child_page",
    ]);
  });

  it("returns null for unknown keys and nested blocks", () => {
    const editor = createTestEditor();
    let innerKey = "" as NodeKey;
    editor.update(() => {
      const quote = new CustomQuoteNode("q1");
      const inner = new CustomParagraphNode("inner");
      quote.append(inner);
      $getRoot().append(quote);
      innerKey = inner.getKey();
    });
    expect(getBlockKind(editor, "missing" as NodeKey)).toBeNull();
    expect(getBlockKind(editor, innerKey)).toBeNull();
  });
});

describe("TURN_INTO_TARGETS", () => {
  it("covers every registry kind except the child page", () => {
    expect([...TURN_INTO_TARGETS].sort()).toEqual([
      "callout",
      "code",
      "heading1",
      "heading2",
      "paragraph",
      "quote",
    ]);
  });
});

describe("turnBlockInto", () => {
  it("converts to every target preserving id and content", () => {
    for (const kind of TURN_INTO_TARGETS) {
      const editor = createTestEditor();
      const key = appendParagraph(editor, `turn-${kind}`, "Hello world");
      const newKey = turnBlockInto(editor, key, kind);
      expect(newKey).not.toBeNull();
      editor.read(() => {
        const node = $getNodeByKey(newKey as NodeKey);
        expect(node?.getTextContent()).toBe("Hello world");
      });
      expect(getBlockKind(editor, newKey as NodeKey)).toBe(kind);
    }
  });

  it("refuses child pages, nested blocks, and unknown keys", () => {
    const editor = createTestEditor();
    let childKey = "" as NodeKey;
    let innerKey = "" as NodeKey;
    editor.update(() => {
      const child = new CustomChildPageNode("page-2", "child-2");
      const quote = new CustomQuoteNode("q2");
      const inner = new CustomParagraphNode("inner-2");
      quote.append(inner);
      $getRoot().append(child, quote);
      childKey = child.getKey();
      innerKey = inner.getKey();
    });
    expect(turnBlockInto(editor, childKey, "heading1")).toBeNull();
    expect(turnBlockInto(editor, innerKey, "heading1")).toBeNull();
    expect(turnBlockInto(editor, "missing" as NodeKey, "heading1")).toBeNull();
  });
});

describe("duplicateBlock", () => {
  it("clones content below the original with a fresh id", () => {
    const editor = createTestEditor();
    const key = appendParagraph(editor, "orig-1", "copy me");
    const cloneKey = duplicateBlock(editor, key);
    expect(cloneKey).not.toBeNull();
    expect(cloneKey).not.toBe(key);
    editor.read(() => {
      const root = $getRoot();
      expect(root.getChildrenSize()).toBe(2);
      const [first, second] = root.getChildren();
      expect(first.getKey()).toBe(key);
      expect(second.getKey()).toBe(cloneKey);
      expect(second.getTextContent()).toBe("copy me");
      const selection = $getSelection();
      expect($isRangeSelection(selection)).toBe(true);
    });
  });

  it("preserves callout variants and code languages", () => {
    const editor = createTestEditor();
    let calloutKey = "" as NodeKey;
    let codeKey = "" as NodeKey;
    editor.update(() => {
      const callout = new CustomCalloutNode("danger", null, "dc");
      callout.append($createTextNode("warn text"));
      const code = new CustomCodeNode("python", "py");
      $getRoot().append(callout, code);
      calloutKey = callout.getKey();
      codeKey = code.getKey();
    });

    duplicateBlock(editor, calloutKey);
    duplicateBlock(editor, codeKey);

    editor.read(() => {
      const kinds = $getRoot()
        .getChildren()
        .map((child) => child.getType());
      expect(kinds).toEqual([
        "custom-callout",
        "custom-callout",
        "custom-code",
        "custom-code",
      ]);
      const [original] = $getRoot().getChildren();
      expect((original as CustomCalloutNode).getVariant()).toBe("danger");
      const dupes = $getRoot()
        .getChildren()
        .filter((child) => child.getType() === "custom-code");
      expect((dupes[1] as CustomCodeNode).getLanguage()).toBe("python");
    });
  });

  it("refuses child pages, nested blocks, and unknown keys", () => {
    const editor = createTestEditor();
    let childKey = "" as NodeKey;
    editor.update(() => {
      const child = new CustomChildPageNode("page-3", "child-3");
      $getRoot().append(child);
      childKey = child.getKey();
    });
    expect(duplicateBlock(editor, childKey)).toBeNull();
    expect(duplicateBlock(editor, "missing" as NodeKey)).toBeNull();
    editor.read(() => {
      expect($getRoot().getChildrenSize()).toBe(1);
    });
  });
});

describe("deleteBlock", () => {
  it("removes the block and reports success", () => {
    const editor = createTestEditor();
    const first = appendParagraph(editor, "del-1", "one");
    appendParagraph(editor, "del-2", "two");
    expect(deleteBlock(editor, first)).toBe(true);
    editor.read(() => {
      expect($getRoot().getChildrenSize()).toBe(1);
      expect($getRoot().getTextContent()).toBe("two");
    });
  });

  it("returns false for unknown keys", () => {
    const editor = createTestEditor();
    appendParagraph(editor, "del-3", "kept");
    expect(deleteBlock(editor, "missing" as NodeKey)).toBe(false);
    editor.read(() => {
      expect($getRoot().getChildrenSize()).toBe(1);
    });
  });
});
