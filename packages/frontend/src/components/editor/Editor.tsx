import { type LexicalEditor } from "lexical";
import { useRef } from "react";

import { AutoFocusPlugin } from "@lexical/react/LexicalAutoFocusPlugin";
import {
  LexicalComposer,
  type InitialConfigType,
} from "@lexical/react/LexicalComposer";
import { RichTextPlugin } from "@lexical/react/LexicalRichTextPlugin";
import { ContentEditable } from "@lexical/react/LexicalContentEditable";
import { HistoryPlugin } from "@lexical/react/LexicalHistoryPlugin";
import { DraggableBlockPlugin_EXPERIMENTAL } from "@lexical/react/LexicalDraggableBlockPlugin";
import { LexicalErrorBoundary } from "@lexical/react/LexicalErrorBoundary";
import SyncPlugin from "./plugins/SyncPlugin";
import HydratePlugin from "./plugins/HydratePlugin";
import {
  CustomParagraphNode,
  paragraphNodeConfig,
} from "./nodes/ParagraphNode";

const theme = {
  // Theme styling goes here
  //...
};

// Catch any errors that occur during Lexical updates and log them
// or throw them as needed. If you don't throw them, Lexical will
// try to recover gracefully without losing user data.
function onError(error: Error, editor: LexicalEditor) {
  console.error(error);
}

type EditorProps = {
  pageId: string;
};

function Editor({ pageId }: EditorProps) {
  const orderMapRef = useRef<Map<string, string>>(new Map());
  const menuRef = useRef(null);
  const targetLineRef = useRef(null);

  const initialConfig: InitialConfigType = {
    namespace: "MyEditor",
    theme,
    onError,
    nodes: [CustomParagraphNode, paragraphNodeConfig],
  };

  return (
    <LexicalComposer initialConfig={initialConfig}>
      <RichTextPlugin
        contentEditable={
          <ContentEditable
            aria-placeholder={"Enter some text..."}
            placeholder={<div>Enter some text...</div>}
          />
        }
        ErrorBoundary={LexicalErrorBoundary}
      />
      <HistoryPlugin />
      <AutoFocusPlugin />
      <HydratePlugin pageId={pageId} orderMapRef={orderMapRef} />
      <SyncPlugin pageId={pageId} orderMapRef={orderMapRef} />

      {/* <DraggableBlockPlugin_EXPERIMENTAL
        anchorElem={document.body}
        menuRef={menuRef}
        targetLineRef={targetLineRef}
        menuComponent={
          <div ref={menuRef} className="drag-handle">
            ::
          </div>
        }
        targetLineComponent={
          <div ref={targetLineRef} className="target-line" />
        }
        isOnMenu={(el) => menuRef.current?.contains(el) ?? false}
      /> */}
    </LexicalComposer>
  );
}

export default Editor;
