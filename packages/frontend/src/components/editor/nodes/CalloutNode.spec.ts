import { describe, expect, it } from "vitest";
import {
  $createParagraphNode,
  $createTextNode,
  $getNodeByKey,
  $getRoot,
  $isElementNode,
  createEditor,
  type LexicalNode,
  type NodeKey,
} from "lexical";
import {
  CALLOUT_MARKDOWN,
  CALLOUT_VARIANTS,
  CustomCalloutNode,
  isCalloutVariant,
  nextCalloutVariant,
  type CalloutVariant,
} from "./CalloutNode";
import {
  CustomParagraphNode,
  paragraphNodeConfig,
} from "./ParagraphNode";
import { convertBlock, getBlockId } from "./block";
import {
  blockTypeToLexicalType,
  lexicalTypeToBlockType,
} from "../serialization";

function createTestEditor() {
  return createEditor({
    namespace: "callout-spec",
    nodes: [CustomParagraphNode, paragraphNodeConfig, CustomCalloutNode],
    onError: (error) => {
      throw error;
    },
  });
}

function readBlock(editor: ReturnType<typeof createTestEditor>, key: NodeKey) {
  let node: LexicalNode | null = null;
  editor.read(() => {
    node = $getNodeByKey(key);
  });
  return node;
}

describe("CustomCalloutNode", () => {
  it("round-trips every variant with emoji and content", () => {
    const editor = createTestEditor();
    const variants: CalloutVariant[] = [...CALLOUT_VARIANTS];
    const keys: NodeKey[] = [];
    editor.update(() => {
      const root = $getRoot();
      for (const [index, variant] of variants.entries()) {
        const callout = new CustomCalloutNode(
          variant,
          index % 2 === 0 ? "⭐" : null,
          `callout-${variant}`,
        );
        callout.append($createTextNode(`Body ${variant}`));
        root.append(callout);
        keys.push(callout.getKey());
      }
    });

    const snapshot: unknown[] = [];
    editor.read(() => {
      for (const key of keys) {
        const node = $getNodeByKey(key);
        if (!(node instanceof CustomCalloutNode)) {
          throw new Error("setup failed");
        }
        snapshot.push(node.exportBlock());
      }
    });

    expect(snapshot).toMatchObject(
      variants.map((variant, index) => ({
        type: "custom-callout",
        version: 1,
        blockId: `callout-${variant}`,
        variant,
        emoji: index % 2 === 0 ? "⭐" : null,
        children: [{ text: `Body ${variant}` }],
      })),
    );

    const hydrated = createTestEditor();
    hydrated.setEditorState(
      hydrated.parseEditorState(
        JSON.stringify({
          root: {
            children: snapshot,
            direction: null,
            format: "",
            indent: 0,
            type: "root",
            version: 1,
          },
        }),
      ),
    );
    hydrated.read(() => {
      const children = $getRoot().getChildren();
      expect(children).toHaveLength(variants.length);
      for (const [index, child] of children.entries()) {
        expect(child.getType()).toBe("custom-callout");
        expect(getBlockId(child)).toBe(`callout-${variants[index]}`);
        if (!(child instanceof CustomCalloutNode)) {
          throw new Error("restored node is not a callout");
        }
        expect(child.getVariant()).toBe(variants[index]);
        expect(child.getEmoji()).toBe(index % 2 === 0 ? "⭐" : null);
        expect(child.getTextContent()).toBe(`Body ${variants[index]}`);
      }
    });
  });

  it("falls back to info/null for corrupt variant and emoji", () => {
    const editor = createTestEditor();
    editor.update(() => {
      const root = $getRoot();
      const callout = CustomCalloutNode.importJSON({
        type: "custom-callout",
        version: 1,
        blockId: "corrupt",
        variant: "banana",
        emoji: 42,
        children: [],
        direction: null,
        format: "",
        indent: 0,
      } as never);
      expect(callout.getVariant()).toBe("info");
      expect(callout.getEmoji()).toBeNull();
      root.append(callout);
    });
  });

  it("cycles variants and persists emoji through setters", () => {
    expect(CALLOUT_VARIANTS).toEqual(["info", "tip", "warning", "danger"]);
    expect(nextCalloutVariant("info")).toBe("tip");
    expect(nextCalloutVariant("danger")).toBe("info");
    expect(isCalloutVariant("tip")).toBe(true);
    expect(isCalloutVariant("nope")).toBe(false);

    const editor = createTestEditor();
    let key!: NodeKey;
    editor.update(() => {
      const root = $getRoot();
      const callout = new CustomCalloutNode("info", "🎉", "c1");
      callout.append($createTextNode("Hey"));
      root.append(callout);
      key = callout.getKey();
    });
    editor.update(() => {
      const node = $getNodeByKey(key);
      if (!(node instanceof CustomCalloutNode)) throw new Error("setup failed");
      node.setVariant(nextCalloutVariant(node.getVariant()));
      expect(node.getVariant()).toBe("tip");
      expect(node.getEmoji()).toBe("🎉");
      node.setEmoji(null);
      expect(node.getEmoji()).toBeNull();
    });
    editor.read(() => {
      const node = $getNodeByKey(key);
      if (!(node instanceof CustomCalloutNode)) throw new Error("setup failed");
      const json = node.exportBlock();
      expect(json.variant).toBe("tip");
      expect(json.emoji).toBeNull();
    });
  });

  it("creates callouts from `> [!variant] ` shortcuts", () => {
    const editor = createTestEditor();
    const cases: Array<[string, CalloutVariant]> = [
      ["note", "info"],
      ["info", "info"],
      ["tip", "tip"],
      ["warning", "warning"],
      ["danger", "danger"],
    ];
    for (const [marker, expected] of cases) {
      editor.update(() => {
        const root = $getRoot();
        root.clear();
        const paragraph = $createParagraphNode();
        const remainder = $createTextNode("Aside");
        paragraph.append(remainder);
        root.append(paragraph);
        const match = new RegExp(`^>\\s\\[\\!(${marker})\\]\\s`).exec(
          `> [!${marker}] Aside`,
        );
        if (!match) throw new Error("regexp setup failed");
        CALLOUT_MARKDOWN.replace(paragraph, [remainder], match, false);
        const children = $getRoot().getChildren();
        expect(children).toHaveLength(1);
        expect(children[0].getType()).toBe("custom-callout");
        if (!(children[0] instanceof CustomCalloutNode)) {
          throw new Error("not a callout");
        }
        expect(children[0].getVariant()).toBe(expected);
        expect(getBlockId(children[0])).toEqual(expect.any(String));
        expect(children[0].getTextContent()).toBe("Aside");
      });
    }
  });

  it("maps through the serialization registry", () => {
    expect(lexicalTypeToBlockType("custom-callout")).toBe("CALLOUT");
    expect(blockTypeToLexicalType("CALLOUT")).toBe("custom-callout");
  });

  it("converts paragraph → callout keeping id and content", () => {
    const editor = createTestEditor();
    let sourceKey!: NodeKey;
    const sourceId = "convert-me";
    editor.update(() => {
      const root = $getRoot();
      const source = new CustomParagraphNode(sourceId);
      source.append($createTextNode("Note this"));
      root.append(source);
      sourceKey = source.getKey();
    });

    const source = readBlock(editor, sourceKey);
    if (!$isElementNode(source)) throw new Error("setup failed");
    const newKey = convertBlock(
      editor,
      source,
      () => new CustomCalloutNode("tip", null),
    );

    editor.read(() => {
      const converted = $getNodeByKey(newKey);
      expect(converted?.getType()).toBe("custom-callout");
      expect(getBlockId(converted)).toBe(sourceId);
      if (!(converted instanceof CustomCalloutNode)) {
        throw new Error("converted node is not a callout");
      }
      expect(converted.getVariant()).toBe("tip");
      expect(converted.getTextContent()).toBe("Note this");
    });
  });
});
