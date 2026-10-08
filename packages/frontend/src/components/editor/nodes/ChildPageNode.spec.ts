import { describe, expect, it } from "vitest";
import {
  $getNodeByKey,
  $getRoot,
  $isElementNode,
  createEditor,
  type LexicalNode,
  type NodeKey,
} from "lexical";
import {
  $createChildPageNode,
  $isChildPageNode,
  CustomChildPageNode,
  type SerializedChildPageNode,
} from "./ChildPageNode";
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
    namespace: "child-page-spec",
    nodes: [CustomParagraphNode, paragraphNodeConfig, CustomChildPageNode],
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

describe("CustomChildPageNode", () => {
  it("is an atomic, non-editable block carrying the child id", () => {
    const editor = createTestEditor();
    editor.update(() => {
      const node = $createChildPageNode("child-1", "block-1");
      expect(node.getType()).toBe("custom-child-page");
      expect(node).toBeInstanceOf(CustomChildPageNode);
      expect(node.getChildPageId()).toBe("child-1");
      expect(getBlockId(node)).toBe("block-1");
      expect(node.isInline()).toBe(false);
      expect(node.isIsolated()).toBe(true);
      expect($isChildPageNode(node)).toBe(true);
      expect($isChildPageNode($getRoot())).toBe(false);
    });
  });

  it("round-trips id and child id without children", () => {
    const editor = createTestEditor();
    let key!: NodeKey;
    editor.update(() => {
      const root = $getRoot();
      const node = new CustomChildPageNode("child-9", "block-9");
      root.append(node);
      key = node.getKey();
    });

    let json!: SerializedChildPageNode;
    editor.read(() => {
      const node = $getNodeByKey(key);
      if (!($isChildPageNode(node))) throw new Error("setup failed");
      json = node.exportBlock();
    });

    expect(json).toEqual({
      type: "custom-child-page",
      version: 1,
      blockId: "block-9",
      childPageId: "child-9",
    });

    const hydrated = createTestEditor();
    hydrated.setEditorState(
      hydrated.parseEditorState(
        JSON.stringify({
          root: {
            children: [json],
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
      expect(children).toHaveLength(1);
      const restored = children[0];
      expect(restored.getType()).toBe("custom-child-page");
      expect(getBlockId(restored)).toBe("block-9");
      if (!$isChildPageNode(restored)) throw new Error("not a child page");
      expect(restored.getChildPageId()).toBe("child-9");
    });
  });

  it("tolerates missing child ids on import", () => {
    const editor = createTestEditor();
    editor.update(() => {
      const node = CustomChildPageNode.importJSON({
        type: "custom-child-page",
        version: 1,
        blockId: "b1",
        childPageId: undefined,
      } as never);
      expect(node.getChildPageId()).toBe("");
    });
  });

  it("maps through the serialization registry", () => {
    expect(lexicalTypeToBlockType("custom-child-page")).toBe("CHILD_PAGE");
    expect(blockTypeToLexicalType("CHILD_PAGE")).toBe("custom-child-page");
  });

  it("refuses conversion (decorators carry no children)", () => {
    const editor = createTestEditor();
    let sourceKey!: NodeKey;
    editor.update(() => {
      const root = $getRoot();
      const source = new CustomParagraphNode("p1");
      root.append(source);
      sourceKey = source.getKey();
    });
    const source = readBlock(editor, sourceKey);
    if (!$isElementNode(source)) throw new Error("setup failed");
    expect(() =>
      convertBlock(
        editor,
        source,
        () => new CustomChildPageNode("child-x") as never,
      ),
    ).toThrow(/target must be an element/);
  });
});
