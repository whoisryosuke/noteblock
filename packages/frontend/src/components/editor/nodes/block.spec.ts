import { describe, expect, it } from "vitest";
import {
  $createTextNode,
  $getNodeByKey,
  $getRoot,
  $isElementNode,
  $isTextNode,
  createEditor,
  ElementNode,
  type LexicalNode,
  type NodeKey,
  type SerializedElementNode,
} from "lexical";
import {
  CustomParagraphNode,
  paragraphNodeConfig,
  type SerializedCustomParagraphNode,
} from "./ParagraphNode";
import {
  CustomHeading1Node,
  CustomHeading2Node,
  headingNodeConfig,
} from "./HeadingNode";
import { CustomQuoteNode, quoteNodeConfig } from "./QuoteNode";
import { CustomCalloutNode } from "./CalloutNode";
import { CustomCodeNode, codeNodeConfig } from "./CodeNode";
import {
  convertBlock,
  createBlockId,
  exportChildrenJSON,
  getBlockId,
  readBlockId,
  setBlockId,
  stampBlockJSON,
} from "./block";

/**
 * Minimal inline-element fixture for the nesting test (stands in for
 * link-like nodes; links themselves are not a v1 block).
 */
function createFixtureClass(type: string, inline = false) {
  class FixtureBlockNode extends ElementNode {
    __blockId: string;

    static getType(): string {
      return type;
    }

    static clone(node: FixtureBlockNode): FixtureBlockNode {
      // Key preservation is contractual: Lexical verifies it in dev
      // ($cloneWithProperties) and duplicates corrupt the document.
      return new FixtureBlockNode(node.__blockId, node.getKey());
    }

    constructor(blockId?: string, key?: NodeKey) {
      super(key);
      this.__blockId = createBlockId(blockId);
    }

    static importJSON(serialized: SerializedElementNode): FixtureBlockNode {
      const node = new FixtureBlockNode(readBlockId(serialized));
      node.setFormat(serialized.format);
      node.setIndent(serialized.indent);
      node.setDirection(serialized.direction);
      return node;
    }

    exportJSON(): SerializedElementNode & { blockId: string } {
      const json = super.exportJSON() as SerializedElementNode & {
        blockId?: string;
      };
      const id = getBlockId(this) ?? createBlockId();
      const stamped = stampBlockJSON(json, type, id);
      stamped.children = exportChildrenJSON(this);
      return stamped;
    }

    createDOM(): HTMLElement {
      return document.createElement("div");
    }

    updateDOM(): boolean {
      return false;
    }

    isInline(): boolean {
      return inline;
    }
  }
  return FixtureBlockNode;
}

const FixtureLink = createFixtureClass("test-link", true);

function createTestEditor() {
  return createEditor({
    namespace: "block-spec",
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
      FixtureLink,
    ],
    onError: (error) => {
      throw error;
    },
  });
}

/** A paragraph with plain + bold text, addressable by key. */
function $insertTestParagraph(
  blockId: string,
  createBlock: (blockId: string) => ElementNode = (id) =>
    new CustomParagraphNode(id),
): ElementNode {
  const root = $getRoot();
  const block = createBlock(blockId);
  const plain = $createTextNode("Hello ");
  const bold = $createTextNode("world");
  bold.setFormat(1);
  block.append(plain, bold);
  root.append(block);
  return block;
}

function readBlock(editor: ReturnType<typeof createTestEditor>, key: NodeKey) {
  let node: LexicalNode | null = null;
  editor.read(() => {
    node = $getNodeByKey(key);
  });
  return node;
}

describe("block identity helpers", () => {
  it("mints unique ids and keeps persisted ones", () => {
    expect(createBlockId("kept")).toBe("kept");
    expect(createBlockId()).not.toBe(createBlockId());
  });

  it("reads and writes ids, tolerating plain nodes", () => {
    expect(getBlockId(null)).toBeNull();
    expect(getBlockId(undefined)).toBeNull();
    const editor = createTestEditor();
    editor.update(() => {
      const plain = $createTextNode("x");
      expect(getBlockId(plain)).toBeNull();
      setBlockId(plain, "b1");
      expect(getBlockId(plain)).toBe("b1");
    });
  });

  it("reads persisted ids and mints missing ones", () => {
    expect(readBlockId({ blockId: "b9" })).toBe("b9");
    expect(typeof readBlockId({})).toBe("string");
  });

  it("stamps type, version, and block id", () => {
    const stamped = stampBlockJSON(
      { type: "x", version: 0 },
      "custom-paragraph",
      "b1",
    );
    expect(stamped.type).toBe("custom-paragraph");
    expect(stamped.version).toBe(1);
    expect(stamped.blockId).toBe("b1");
  });
});

describe("convertBlock", () => {
  const kinds = [
    {
      name: "paragraph",
      type: "custom-paragraph",
      create: (id: string) => new CustomParagraphNode(id),
    },
    {
      name: "heading1",
      type: "custom-heading-1",
      create: (id: string) => new CustomHeading1Node(id),
    },
    {
      name: "heading2",
      type: "custom-heading-2",
      create: (id: string) => new CustomHeading2Node(id),
    },
    {
      name: "quote",
      type: "custom-quote",
      create: (id: string) => new CustomQuoteNode(id),
    },
    {
      name: "callout",
      type: "custom-callout",
      create: (id: string) => new CustomCalloutNode("info", null, id),
    },
    {
      name: "code",
      type: "custom-code",
      create: (id: string) => new CustomCodeNode(undefined, id),
    },
  ];

  for (const from of kinds) {
    for (const to of kinds) {
      it(`preserves id, position, and content: ${from.name} → ${to.name}`, () => {
        const editor = createTestEditor();
        let sourceKey!: NodeKey;
        let siblingKey!: NodeKey;
        const sourceId = `block-${from.name}-${to.name}`;

        editor.update(() => {
          const source = $insertTestParagraph(sourceId, from.create);
          sourceKey = source.getKey();
          const sibling = $insertTestParagraph(`sibling-${sourceId}`, from.create);
          siblingKey = sibling.getKey();
        });

        let updateCount = 0;
        const unregister = editor.registerUpdateListener(() => {
          updateCount += 1;
        });

        const source = readBlock(editor, sourceKey);
        if (!$isElementNode(source)) throw new Error("setup failed");
        // Single editor.update by construction of convertBlock.
        const newKey = convertBlock(editor, source, () => to.create("ignored"));
        expect(updateCount).toBe(1);

        editor.read(() => {
          const root = $getRoot();
          const children = root.getChildren();
          // Same position (first slot), sibling untouched.
          expect(children).toHaveLength(2);
          expect(children[0].getKey()).toBe(newKey);
          expect(children[1].getKey()).toBe(siblingKey);
          // New node, same block identity, target type.
          expect(newKey).not.toBe(sourceKey);
          const converted = $getNodeByKey(newKey);
          expect(converted?.getType()).toBe(to.type);
          expect(getBlockId(converted)).toBe(sourceId);
          if ($isElementNode(converted)) {
            expect(converted.getTextContent()).toBe("Hello world");
            const formats = converted
              .getChildren()
              .filter($isTextNode)
              .map((child) => child.getFormat());
            expect(formats).toContain(1);
          } else {
            throw new Error("converted node is not an element");
          }
        });
        unregister();
      });
    }
  }

  // NOTE: convertBlock manages its own editor.update — calling it from
  // inside another update would queue instead of running, so these call it
  // at the top level (as the block menu will).
  it("throws for unknown sources", () => {
    const editor = createTestEditor();
    let detached!: CustomParagraphNode;
    editor.update(() => {
      detached = new CustomParagraphNode("detached");
    });
    expect(() =>
      convertBlock(editor, detached, () => new CustomHeading1Node()),
    ).toThrow(/no longer exists/);
  });

  it("refuses to convert the root", () => {
    const editor = createTestEditor();
    let root: LexicalNode | null = null;
    editor.read(() => {
      root = $getRoot();
    });
    if (root === null || !$isElementNode(root)) throw new Error("setup failed");
    const rootNode: ElementNode = root;
    expect(() =>
      convertBlock(editor, rootNode, () => new CustomHeading1Node()),
    ).toThrow(/detached/);
  });
});

describe("CustomParagraphNode persistence", () => {
  it("exportBlock fills children (no self-recursion) and round-trips", () => {
    const editor = createTestEditor();
    let key!: NodeKey;
    editor.update(() => {
      const root = $getRoot();
      const block = new CustomParagraphNode("b1");
      const link = new FixtureLink();
      link.append($createTextNode("click"));
      block.append($createTextNode("see "), link, $createTextNode(" now"));
      root.append(block);
      key = block.getKey();
    });

    let json!: SerializedCustomParagraphNode;
    editor.read(() => {
      const node = $getNodeByKey(key);
      if (!(node instanceof CustomParagraphNode)) {
        throw new Error("setup failed");
      }
      json = node.exportBlock();
    });

    expect(json.type).toBe("custom-paragraph");
    expect(json.version).toBe(1);
    expect(json.blockId).toBe("b1");
    expect(json.children).toHaveLength(3);
    const linkJson = json.children[1] as SerializedElementNode & {
      children: SerializedElementNode[];
    };
    expect(linkJson.children).toHaveLength(1);

    // Hydration restores id and the full inline tree (importJSON +
    // framework child appending).
    const hydrated = createTestEditor();
    const state = hydrated.parseEditorState(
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
    );
    hydrated.setEditorState(state);
    hydrated.read(() => {
      const root = $getRoot();
      const children = root.getChildren();
      expect(children).toHaveLength(1);
      const restored = children[0];
      expect(restored.getType()).toBe("custom-paragraph");
      expect(getBlockId(restored)).toBe("b1");
      if ($isElementNode(restored)) {
        expect(restored.getTextContent()).toBe("see click now");
      } else {
        throw new Error("restored node is not an element");
      }
    });
  });
});
