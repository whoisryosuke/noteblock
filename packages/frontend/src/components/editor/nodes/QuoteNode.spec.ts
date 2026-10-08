import { describe, expect, it } from "vitest";
import { QUOTE } from "@lexical/markdown";
import { $createQuoteNode } from "@lexical/rich-text";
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
  CustomParagraphNode,
  paragraphNodeConfig,
} from "./ParagraphNode";
import { CustomQuoteNode, quoteNodeConfig } from "./QuoteNode";
import { convertBlock, getBlockId } from "./block";
import {
  blockTypeToLexicalType,
  lexicalTypeToBlockType,
} from "../serialization";

function createTestEditor() {
  return createEditor({
    namespace: "quote-spec",
    nodes: [
      CustomParagraphNode,
      paragraphNodeConfig,
      CustomQuoteNode,
      quoteNodeConfig,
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

describe("CustomQuoteNode", () => {
  it("replaces the stock quote node", () => {
    const editor = createTestEditor();
    editor.update(() => {
      const node = $createQuoteNode();
      expect(node.getType()).toBe("custom-quote");
      expect(node).toBeInstanceOf(CustomQuoteNode);
      expect(getBlockId(node)).toEqual(expect.any(String));
    });
  });

  it("round-trips with id and content", () => {
    const editor = createTestEditor();
    let key!: NodeKey;
    editor.update(() => {
      const root = $getRoot();
      const quote = new CustomQuoteNode("q1");
      quote.append($createTextNode("Cited words"));
      root.append(quote);
      key = quote.getKey();
    });

    let json!: ReturnType<CustomQuoteNode["exportBlock"]>;
    editor.read(() => {
      const node = $getNodeByKey(key);
      if (!(node instanceof CustomQuoteNode)) throw new Error("setup failed");
      json = node.exportBlock();
    });

    expect(json).toMatchObject({
      type: "custom-quote",
      version: 1,
      blockId: "q1",
      children: [{ text: "Cited words" }],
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
      expect(children[0].getType()).toBe("custom-quote");
      expect(getBlockId(children[0])).toBe("q1");
      if ($isElementNode(children[0])) {
        expect(children[0].getTextContent()).toBe("Cited words");
      } else {
        throw new Error("restored node is not an element");
      }
    });
  });

  it("creates our node from the `> ` shortcut", () => {
    const editor = createTestEditor();
    editor.update(() => {
      const root = $getRoot();
      root.clear();
      const paragraph = $createParagraphNode();
      const remainder = $createTextNode("Quoted");
      paragraph.append(remainder);
      root.append(paragraph);
      const match = /^(>\s)/.exec("> Quoted");
      if (!match) throw new Error("regexp setup failed");
      QUOTE.replace(paragraph, [remainder], match, false);
      const children = $getRoot().getChildren();
      expect(children).toHaveLength(1);
      expect(children[0].getType()).toBe("custom-quote");
      expect(getBlockId(children[0])).toEqual(expect.any(String));
      if ($isElementNode(children[0])) {
        expect(children[0].getTextContent()).toBe("Quoted");
      } else {
        throw new Error("quote is not an element");
      }
    });
  });

  it("maps through the serialization registry", () => {
    expect(lexicalTypeToBlockType("custom-quote")).toBe("QUOTE");
    expect(blockTypeToLexicalType("QUOTE")).toBe("custom-quote");
  });

  it("converts paragraph → quote keeping id and content", () => {
    const editor = createTestEditor();
    let sourceKey!: NodeKey;
    const sourceId = "convert-me";
    editor.update(() => {
      const root = $getRoot();
      const source = new CustomParagraphNode(sourceId);
      source.append($createTextNode("Cite me"));
      root.append(source);
      sourceKey = source.getKey();
    });

    const source = readBlock(editor, sourceKey);
    if (!$isElementNode(source)) throw new Error("setup failed");
    const newKey = convertBlock(editor, source, () => new CustomQuoteNode());

    editor.read(() => {
      const converted = $getNodeByKey(newKey);
      expect(converted?.getType()).toBe("custom-quote");
      expect(getBlockId(converted)).toBe(sourceId);
      if ($isElementNode(converted)) {
        expect(converted.getTextContent()).toBe("Cite me");
      } else {
        throw new Error("converted node is not an element");
      }
    });
  });
});
