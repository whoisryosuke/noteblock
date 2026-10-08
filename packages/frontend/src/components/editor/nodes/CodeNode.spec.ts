import { describe, expect, it } from "vitest";
import { CODE } from "@lexical/markdown";
import {
  $createCodeHighlightNode,
  $createCodeNode,
  CodeHighlightNode,
  registerCodeHighlighting,
} from "@lexical/code";
import {
  $createTextNode,
  $getNodeByKey,
  $getRoot,
  $isElementNode,
  $isTextNode,
  createEditor,
  type LexicalNode,
  type NodeKey,
} from "lexical";
import { CustomCodeNode, codeNodeConfig } from "./CodeNode";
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
    namespace: "code-spec",
    nodes: [
      CustomParagraphNode,
      paragraphNodeConfig,
      CustomCodeNode,
      CodeHighlightNode,
      codeNodeConfig,
    ],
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

describe("CustomCodeNode", () => {
  it("replaces the stock code node", () => {
    const editor = createTestEditor();
    editor.update(() => {
      const node = $createCodeNode("typescript");
      expect(node.getType()).toBe("custom-code");
      expect(node).toBeInstanceOf(CustomCodeNode);
      expect(node.getLanguage()).toBe("typescript");
      expect(getBlockId(node)).toEqual(expect.any(String));
    });
  });

  it("round-trips including language", () => {
    const editor = createTestEditor();
    let key!: NodeKey;
    editor.update(() => {
      const root = $getRoot();
      const code = new CustomCodeNode("typescript", "code-1");
      const line1 = $createCodeHighlightNode("const x = 1;", "keyword");
      code.append(line1);
      root.append(code);
      key = code.getKey();
    });

    let json!: ReturnType<CustomCodeNode["exportBlock"]>;
    editor.read(() => {
      const node = $getNodeByKey(key);
      if (!(node instanceof CustomCodeNode)) throw new Error("setup failed");
      json = node.exportBlock();
    });

    expect(json).toMatchObject({
      type: "custom-code",
      version: 1,
      blockId: "code-1",
      language: "typescript",
    });
    expect(json.children).toHaveLength(1);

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
      expect(children[0].getType()).toBe("custom-code");
      expect(getBlockId(children[0])).toBe("code-1");
      if (!(children[0] instanceof CustomCodeNode)) {
        throw new Error("restored node is not code");
      }
      expect(children[0].getLanguage()).toBe("typescript");
      expect(children[0].getTextContent()).toBe("const x = 1;");
    });
  });

  it("creates our node from ``` fences with language", () => {
    const editor = createTestEditor();
    editor.update(() => {
      const root = $getRoot();
      root.clear();
      const startMatch = /^([ \t]*`{3,})([\w-]+)?[ \t]?/.exec("```ts");
      if (!startMatch) throw new Error("regexp setup failed");
      CODE.replace(root, null, startMatch, null, ["const x = 1;"], true);
      const children = $getRoot().getChildren();
      expect(children).toHaveLength(1);
      expect(children[0].getType()).toBe("custom-code");
      if (!(children[0] instanceof CustomCodeNode)) {
        throw new Error("not a custom code node");
      }
      expect(children[0].getLanguage()).toBe("ts");
      expect(getBlockId(children[0])).toEqual(expect.any(String));
      expect(children[0].getTextContent()).toBe("const x = 1;");
    });
  });

  it("carries no inline formatting", () => {
    // Structural: highlight nodes refuse formatting by stock design.
    const editor = createTestEditor();
    editor.update(() => {
      const highlight = $createCodeHighlightNode("hi", "keyword");
      highlight.setFormat(1);
      expect(highlight.getFormat()).toBe(0);
    });

    // Language changes persist through export.
    const langEditor = createTestEditor();
    let key!: NodeKey;
    langEditor.update(() => {
      const root = $getRoot();
      const code = new CustomCodeNode("javascript", "c1");
      code.append($createTextNode("x"));
      root.append(code);
      key = code.getKey();
    });
    langEditor.update(() => {
      const node = $getNodeByKey(key);
      if (!(node instanceof CustomCodeNode)) throw new Error("setup failed");
      node.setLanguage("python");
    });
    langEditor.read(() => {
      const node = $getNodeByKey(key);
      if (!(node instanceof CustomCodeNode)) throw new Error("setup failed");
      expect(node.exportBlock().language).toBe("python");
    });
  });

  it("maps through the serialization registry", () => {
    expect(lexicalTypeToBlockType("custom-code")).toBe("CODE");
    expect(blockTypeToLexicalType("CODE")).toBe("custom-code");
  });

  it("converts paragraph → code keeping id and content", () => {
    const editor = createTestEditor();
    let sourceKey!: NodeKey;
    const sourceId = "convert-me";
    editor.update(() => {
      const root = $getRoot();
      const source = new CustomParagraphNode(sourceId);
      source.append($createTextNode("const x = 1;"));
      root.append(source);
      sourceKey = source.getKey();
    });

    const source = readBlock(editor, sourceKey);
    if (!$isElementNode(source)) throw new Error("setup failed");
    const newKey = convertBlock(editor, source, () => new CustomCodeNode());

    editor.read(() => {
      const converted = $getNodeByKey(newKey);
      expect(converted?.getType()).toBe("custom-code");
      expect(getBlockId(converted)).toBe(sourceId);
      if ($isElementNode(converted)) {
        expect(converted.getTextContent()).toBe("const x = 1;");
      } else {
        throw new Error("converted node is not an element");
      }
      // Converted code carries no bold.
      const leaves = converted
        .getChildren()
        .filter($isTextNode)
        .map((leaf) => leaf.getFormat());
      for (const format of leaves) {
        expect(format).toBe(0);
      }
    });
  });

  it("normalizes stray formatting through highlighting", () => {
    const editor = createTestEditor();
    const unregister = registerCodeHighlighting(editor);
    try {
      editor.update(() => {
        const root = $getRoot();
        const code = new CustomCodeNode("javascript", "c2");
        const bold = $createTextNode("const bold = true;");
        bold.setFormat(1);
        code.append(bold);
        root.append(code);
      });
      editor.read(() => {
        const [code] = $getRoot().getChildren();
        if (!($isElementNode(code) && code.getType() === "custom-code")) {
          throw new Error("setup failed");
        }
        // Tokenizer rebuilt the line as highlight nodes: no bold survives.
        for (const leaf of code.getChildren()) {
          if ($isTextNode(leaf)) {
            expect(leaf.getFormat()).toBe(0);
          }
        }
        expect(code.getTextContent()).toBe("const bold = true;");
      });
    } finally {
      unregister();
    }
  });
});
