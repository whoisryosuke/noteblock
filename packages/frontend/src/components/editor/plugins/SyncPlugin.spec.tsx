// @vitest-environment jsdom
import { LexicalComposer } from "@lexical/react/LexicalComposer";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { ContentEditable } from "@lexical/react/LexicalContentEditable";
import { LexicalErrorBoundary } from "@lexical/react/LexicalErrorBoundary";
import { RichTextPlugin } from "@lexical/react/LexicalRichTextPlugin";
import {
  $createTextNode,
  $getNodeByKey,
  $getRoot,
  type ElementNode,
  type LexicalEditor,
  type NodeKey,
} from "lexical";
import { act, cleanup, render } from "@testing-library/react";
import { useEffect } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { blocksService } from "../../../services/api/block";
import {
  CustomParagraphNode,
  paragraphNodeConfig,
} from "../nodes/ParagraphNode";
import {
  CustomHeading1Node,
  headingNodeConfig,
} from "../nodes/HeadingNode";
import { convertBlock } from "../nodes/block";
import SyncPlugin from "./SyncPlugin";

vi.mock("../../../services/api/block", () => ({
  blocksService: {
    upsert: vi.fn().mockResolvedValue({}),
    remove: vi.fn().mockResolvedValue({}),
    findByPage: vi.fn().mockResolvedValue([]),
  },
}));

const upsertMock = vi.mocked(blocksService.upsert);
const removeMock = vi.mocked(blocksService.remove);

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

function Harness({
  pageId,
  orderMapRef,
  onEditor,
}: {
  pageId: string;
  orderMapRef: React.RefObject<Map<string, string>>;
  onEditor: (editor: LexicalEditor) => void;
}) {
  const [editor] = useLexicalComposerContext();
  useEffect(() => {
    onEditor(editor);
  }, [editor, onEditor]);
  return (
    <SyncPlugin pageId={pageId} orderMapRef={orderMapRef} />
  );
}

function mount(pageId = "page-1") {
  vi.useFakeTimers();
  let editor!: LexicalEditor;
  const orderMapRef = { current: new Map<string, string>() };
  render(
    <LexicalComposer
      initialConfig={{
        namespace: "sync-spec",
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
      <Harness
        pageId={pageId}
        orderMapRef={orderMapRef}
        onEditor={(e) => (editor = e)}
      />
    </LexicalComposer>,
  );
  return { editor, orderMapRef };
}

/** Discrete updates commit synchronously, so the update listener fires now. */
function update(editor: LexicalEditor, fn: () => void) {
  act(() => {
    editor.update(fn, { discrete: true });
  });
}

function flush() {
  act(() => {
    vi.advanceTimersByTime(1000);
  });
}

describe("SyncPlugin dirty-block sync", () => {
  beforeEach(() => {
    upsertMock.mockClear();
    removeMock.mockClear();
  });

  it("upserts a block whose text changed", () => {
    const { editor, orderMapRef } = mount();
    let blockId = "";
    update(editor, () => {
      // RichTextPlugin starts the editor with an empty paragraph.
      $getRoot().clear();
      const para = new CustomParagraphNode("text-1");
      para.append($createTextNode("before"));
      $getRoot().append(para);
      blockId = para.getBlockId();
    });
    orderMapRef.current.set(blockId, "a0");
    upsertMock.mockClear();

    // Touch the text node so the block is dirty.
    update(editor, () => {
      const para = $getRoot().getFirstChild();
      if (para && para.getType() === "custom-paragraph") {
        const text = (para as CustomParagraphNode).getFirstChild();
        if (text) text.markDirty();
      }
    });
    flush();

    expect(upsertMock).toHaveBeenCalledTimes(1);
    expect(upsertMock.mock.calls[0][0]).toMatchObject({
      id: blockId,
      type: "PARAGRAPH",
    });
  });

  it("upserts a newly inserted block with an order between its siblings", () => {
    const { editor, orderMapRef } = mount();
    let firstId = "";
    update(editor, () => {
      $getRoot().clear();
      const first = new CustomParagraphNode("first-1");
      first.append($createTextNode("one"));
      $getRoot().append(first);
      firstId = first.getBlockId();
    });
    orderMapRef.current.set(firstId, "a0");
    upsertMock.mockClear();

    update(editor, () => {
      const second = new CustomParagraphNode("second-1");
      second.append($createTextNode("two"));
      $getRoot().getFirstChild()?.insertAfter(second);
    });
    flush();

    // Both the new block and its touched sibling sync (idempotent upserts).
    expect(upsertMock).toHaveBeenCalledTimes(2);
    const calls = upsertMock.mock.calls.map((args) => args[0]) as Array<{
      id: string;
      order: string;
    }>;
    const payload = calls.find((call) => call.id !== firstId);
    expect(payload).toBeDefined();
    // Appended after `a0` with nothing to the right.
    expect(payload?.order).toBe("a1");
    expect(orderMapRef.current.get(payload?.id ?? "")).toBe("a1");
  });

  it("upserts a converted block with its new type", async () => {
    const { editor, orderMapRef } = mount();
    let blockId = "";
    let nodeKey = "" as NodeKey;
    update(editor, () => {
      $getRoot().clear();
      const para = new CustomParagraphNode("conv-1");
      para.append($createTextNode("convert me"));
      $getRoot().append(para);
      blockId = para.getBlockId();
      nodeKey = para.getKey();
    });
    orderMapRef.current.set(blockId, "a0");
    upsertMock.mockClear();

    let target: ElementNode | null = null;
    editor.read(() => {
      const node = $getNodeByKey(nodeKey);
      if (node && node.getType() === "custom-paragraph") {
        target = node as ElementNode;
      }
    });
    if (!target) throw new Error("setup failed");
    const source: ElementNode = target;
    // Async act: convertBlock's non-discrete update commits in a microtask.
    await act(async () => {
      convertBlock(editor, source, () => new CustomHeading1Node());
    });
    flush();

    expect(upsertMock).toHaveBeenCalledTimes(1);
    expect(upsertMock.mock.calls[0][0]).toMatchObject({
      id: blockId,
      type: "HEADING_1",
      order: "a0",
    });
  });

  it("removes a deleted block", () => {
    const { editor, orderMapRef } = mount();
    let blockId = "";
    update(editor, () => {
      $getRoot().clear();
      const para = new CustomParagraphNode("gone-1");
      para.append($createTextNode("bye"));
      $getRoot().append(para);
      blockId = para.getBlockId();
    });
    orderMapRef.current.set(blockId, "a0");
    upsertMock.mockClear();

    update(editor, () => {
      $getRoot().getFirstChild()?.remove();
    });
    flush();

    expect(removeMock).toHaveBeenCalledWith(blockId);
    expect(orderMapRef.current.has(blockId)).toBe(false);
  });
});
