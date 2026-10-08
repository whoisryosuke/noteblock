// @vitest-environment jsdom
import { LexicalComposer } from "@lexical/react/LexicalComposer";
import { ContentEditable } from "@lexical/react/LexicalContentEditable";
import { LexicalErrorBoundary } from "@lexical/react/LexicalErrorBoundary";
import { RichTextPlugin } from "@lexical/react/LexicalRichTextPlugin";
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
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useEffect } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CustomParagraphNode,
  paragraphNodeConfig,
} from "../nodes/ParagraphNode";
import {
  CustomHeading1Node,
  headingNodeConfig,
} from "../nodes/HeadingNode";
import {
  applySlashOption,
  filterTurnIntoOptions,
  slashTriggerBlockKey,
} from "./blockMenuOps";
import SlashMenuPlugin from "./SlashMenuPlugin";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";

function Probe({ onEditor }: { onEditor: (editor: LexicalEditor) => void }) {
  const [editor] = useLexicalComposerContext();
  useEffect(() => {
    onEditor(editor);
  }, [editor, onEditor]);
  return null;
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function createTestEditor(): LexicalEditor {
  return createEditor({
    namespace: "slash-menu-spec",
    nodes: [
      CustomParagraphNode,
      paragraphNodeConfig,
      CustomHeading1Node,
      headingNodeConfig,
    ],
    onError: (error) => {
      throw error;
    },
  });
}

/** Paragraph with `text`, caret collapsed at the end, inside editor. */
function setupBlock(
  editor: LexicalEditor,
  text: string,
): NodeKey {
  let key = "" as NodeKey;
  editor.update(
    () => {
      $getRoot().clear();
      const para = new CustomParagraphNode("slash-1");
      const textNode = $createTextNode(text);
      para.append(textNode);
      $getRoot().append(para);
      key = para.getKey();
      textNode.select(text.length, text.length);
    },
    { discrete: true },
  );
  return key;
}

describe("filterTurnIntoOptions", () => {
  it("returns everything on empty query, filters by label and keywords", () => {
    expect(filterTurnIntoOptions("")).toHaveLength(6);
    expect(filterTurnIntoOptions("hea")).toEqual(["heading1", "heading2"]);
    expect(filterTurnIntoOptions("```")).toEqual(["code"]);
    expect(filterTurnIntoOptions("zzz")).toEqual([]);
  });
});

describe("slashTriggerBlockKey", () => {
  it("matches slashes on otherwise-empty blocks", () => {
    const editor = createTestEditor();
    const key = setupBlock(editor, "/hea");
    expect(slashTriggerBlockKey(editor, "hea")).toBe(key);
  });

  it("matches a bare slash", () => {
    const editor = createTestEditor();
    const key = setupBlock(editor, "/");
    expect(slashTriggerBlockKey(editor, "")).toBe(key);
  });

  it("rejects slashes after other text", () => {
    const editor = createTestEditor();
    setupBlock(editor, "hello /hea");
    expect(slashTriggerBlockKey(editor, "hea")).toBeNull();
  });
});

describe("applySlashOption", () => {
  it("converts, clears the query text, and lands the caret", () => {
    const editor = createTestEditor();
    const key = setupBlock(editor, "/hea");
    const newKey = applySlashOption(editor, key, "heading1");
    expect(newKey).not.toBeNull();
    editor.read(() => {
      const node = $getNodeByKey(newKey as NodeKey);
      expect(node?.getType()).toBe("custom-heading-1");
      expect(node?.getTextContent()).toBe("");
      const selection = $getSelection();
      expect($isRangeSelection(selection)).toBe(true);
    });
  });
});

describe("slash menu integration", () => {
  it("slash text opens the picker and Enter converts the block", async () => {
    // jsdom ranges have no layout: stub the rect the menu positions against.
    const rangeProto = Range.prototype as Range & {
      getBoundingClientRect?: () => DOMRect;
    };
    rangeProto.getBoundingClientRect = () =>
      ({
        top: 0,
        bottom: 20,
        left: 0,
        right: 100,
        width: 100,
        height: 20,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      }) as DOMRect;
    // jsdom lacks ResizeObserver (anchor positioning) — stub it.
    class NoopResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    vi.stubGlobal("ResizeObserver", NoopResizeObserver);
    try {
    const user = userEvent.setup();
    let editor!: LexicalEditor;
    render(
      <LexicalComposer
        initialConfig={{
          namespace: "slash-integration",
          nodes: [
            CustomParagraphNode,
            paragraphNodeConfig,
            CustomHeading1Node,
            headingNodeConfig,
          ],
          onError: (error) => {
            throw error;
          },
        }}
      >
        <RichTextPlugin
          contentEditable={<ContentEditable />}
          ErrorBoundary={LexicalErrorBoundary}
        />
        <SlashMenuPlugin />
        <Probe onEditor={(e) => (editor = e)} />
      </LexicalComposer>,
    );

    // Drive the editor programmatically (jsdom keystrokes don't reach
    // Lexical's input pipeline); the trigger→menu→select path is real.
    act(() => {
      editor.update(
        () => {
          $getRoot().clear();
          const para = new CustomParagraphNode("slash-live");
          const text = $createTextNode("/hea");
          para.append(text);
          $getRoot().append(para);
          text.select(4, 4);
        },
        { discrete: true },
      );
    });
    const editable = document.querySelector(
      '[contenteditable="true"]',
    ) as HTMLElement;
    editable.focus();

    expect(
      await screen.findByRole("listbox", { name: "Block types" }),
    ).toBeDefined();
    expect(
      screen.getByRole("option", { name: "Heading 1" }),
    ).toBeDefined();
    expect(screen.queryByRole("option", { name: "Quote" })).toBeNull();

    await user.keyboard("{Enter}");
    // The pick applies in a microtask past the plugin's update commit;
    // poll for the settled state instead of assuming flush timing.
    await vi.waitFor(() => {
      let type = "";
      editor.read(() => {
        type = $getRoot().getFirstChild()?.getType() ?? "";
      });
      expect(type).toBe("custom-heading-1");
    });
    expect(screen.queryByRole("option")).toBeNull();
    editor.read(() => {
      expect($getRoot().getFirstChild()?.getType()).toBe("custom-heading-1");
      expect($getRoot().getTextContent()).toBe("");
    });
    } finally {
      vi.unstubAllGlobals();
      Reflect.deleteProperty(rangeProto, "getBoundingClientRect");
    }
  });
});
