import { describe, expect, it } from "vitest";
import { HEADING } from "@lexical/markdown";
import {
  $createHeadingNode,
  type HeadingTagType,
} from "@lexical/rich-text";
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
  CustomHeading1Node,
  CustomHeading2Node,
  headingNodeConfig,
} from "./HeadingNode";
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
    namespace: "heading-spec",
    nodes: [
      CustomParagraphNode,
      paragraphNodeConfig,
      CustomHeading1Node,
      CustomHeading2Node,
      headingNodeConfig,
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

describe("CustomHeadingNode", () => {
  it("replaces stock headings by tag, downgrading h3+", () => {
    const editor = createTestEditor();
    const tags: HeadingTagType[] = ["h1", "h2", "h3", "h6"];
    const expected = [
      "custom-heading-1",
      "custom-heading-2",
      "custom-heading-2",
      "custom-heading-2",
    ];
    editor.update(() => {
      for (const [index, tag] of tags.entries()) {
        const node = $createHeadingNode(tag);
        expect(node.getType()).toBe(expected[index]);
        expect(node.getTag()).toBe(index < 2 ? tag : "h2");
        expect(getBlockId(node)).toEqual(expect.any(String));
      }
    });
  });

  it("round-trips h1 and h2 with id, tag, and content", () => {
    const editor = createTestEditor();
    let h1Key!: NodeKey;
    let h2Key!: NodeKey;
    editor.update(() => {
      const root = $getRoot();
      const h1 = new CustomHeading1Node("h1-id");
      h1.append($createTextNode("Big"));
      const h2 = new CustomHeading2Node("h2-id");
      h2.append($createTextNode("Small"));
      root.append(h1, h2);
      h1Key = h1.getKey();
      h2Key = h2.getKey();
    });

    const snapshot: unknown[] = [];
    editor.read(() => {
      for (const key of [h1Key, h2Key]) {
        const node = $getNodeByKey(key);
        if (
          !(
            node instanceof CustomHeading1Node ||
            node instanceof CustomHeading2Node
          )
        ) {
          throw new Error("setup failed");
        }
        snapshot.push(node.exportBlock());
      }
    });

    expect(snapshot).toMatchObject([
      {
        type: "custom-heading-1",
        version: 1,
        blockId: "h1-id",
        tag: "h1",
        children: [{ text: "Big" }],
      },
      {
        type: "custom-heading-2",
        version: 1,
        blockId: "h2-id",
        tag: "h2",
        children: [{ text: "Small" }],
      },
    ]);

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
      expect(children.map((child) => child.getType())).toEqual([
        "custom-heading-1",
        "custom-heading-2",
      ]);
      expect(children.map((child) => getBlockId(child))).toEqual([
        "h1-id",
        "h2-id",
      ]);
      const tags = children.map((child) =>
        child instanceof CustomHeading1Node ||
        child instanceof CustomHeading2Node
          ? child.getTag()
          : null,
      );
      expect(tags).toEqual(["h1", "h2"]);
      expect(
        children.map((child) =>
          $isElementNode(child) ? child.getTextContent() : null,
        ),
      ).toEqual(["Big", "Small"]);
    });
  });

  it("creates our nodes from `# ` and `## ` shortcuts", () => {
    const editor = createTestEditor();
    for (const [marker, expectedType, expectedText] of [
      ["# ", "custom-heading-1", "Title one"],
      ["## ", "custom-heading-2", "Title two"],
    ] as const) {
      editor.update(() => {
        const root = $getRoot();
        root.clear();
        const paragraph = $createParagraphNode();
        const remainder = $createTextNode(expectedText);
        paragraph.append(remainder);
        root.append(paragraph);
        const match = new RegExp(`^(${marker.trim()})\\s`).exec(
          `${marker}${expectedText}`,
        );
        if (!match) throw new Error("regexp setup failed");
        HEADING.replace(paragraph, [remainder], match, false);
        const children = $getRoot().getChildren();
        expect(children).toHaveLength(1);
        expect(children[0].getType()).toBe(expectedType);
        expect(getBlockId(children[0])).toEqual(expect.any(String));
        if ($isElementNode(children[0])) {
          expect(children[0].getTextContent()).toBe(expectedText);
        } else {
          throw new Error("heading is not an element");
        }
      });
    }
  });

  it("maps both types through the serialization registry", () => {
    expect(lexicalTypeToBlockType("custom-heading-1")).toBe("HEADING_1");
    expect(lexicalTypeToBlockType("custom-heading-2")).toBe("HEADING_2");
    expect(blockTypeToLexicalType("HEADING_1")).toBe("custom-heading-1");
    expect(blockTypeToLexicalType("HEADING_2")).toBe("custom-heading-2");
  });

  it("converts paragraph → heading keeping id and content", () => {
    const editor = createTestEditor();
    let sourceKey!: NodeKey;
    const sourceId = "convert-me";
    editor.update(() => {
      const root = $getRoot();
      const source = new CustomParagraphNode(sourceId);
      source.append($createTextNode("Promote me"));
      root.append(source);
      sourceKey = source.getKey();
    });

    const source = readBlock(editor, sourceKey);
    if (!$isElementNode(source)) throw new Error("setup failed");
    const newKey = convertBlock(editor, source, () => new CustomHeading1Node());

    editor.read(() => {
      const converted = $getNodeByKey(newKey);
      expect(converted?.getType()).toBe("custom-heading-1");
      expect(getBlockId(converted)).toBe(sourceId);
      if ($isElementNode(converted)) {
        expect(converted.getTextContent()).toBe("Promote me");
      } else {
        throw new Error("converted node is not an element");
      }
    });
  });
});
