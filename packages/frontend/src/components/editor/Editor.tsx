import { type LexicalEditor } from "lexical";
import { useEffect, useRef, useState } from "react";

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
import { css } from "../../../styled-system/css";

const containerStyle = css({
  position: "relative",
  pl: 6,
});

const targetLineStyle = css({
  position: "absolute",
  top: 0,
  left: 0,
  height: "4px",
  background: "deepskyblue",
  opacity: 0,
  pointerEvents: "none",
  willChange: "transform",
});
const dragHandleStyle = css({
  position: "absolute",
  top: 0,
  left: 0,
  opacity: 0,
  willChange: "transform",
  cursor: "grab",
  zIndex: 10,
  "&:active": { cursor: "grabbing" },
});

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
  // Represents the order of blocks by ID
  const nodeOrderRef = useRef<string[]>([]);
  // Maps Block IDs to their order
  const orderMapRef = useRef<Map<string, string>>(new Map());
  const menuRef = useRef(null);
  const targetLineRef = useRef(null);
  const containerRef = useRef(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (containerRef.current) {
      setLoaded(true);
    }
  }, []); // Runs once after the component mounts

  const initialConfig: InitialConfigType = {
    namespace: "MyEditor",
    theme,
    onError,
    nodes: [CustomParagraphNode, paragraphNodeConfig],
  };

  return (
    <div ref={containerRef} className={containerStyle}>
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
        <HydratePlugin
          pageId={pageId}
          orderMapRef={orderMapRef}
          nodeOrderRef={nodeOrderRef}
        />
        <SyncPlugin
          pageId={pageId}
          orderMapRef={orderMapRef}
          nodeOrderRef={nodeOrderRef}
        />

        {loaded && (
          <DraggableBlockPlugin_EXPERIMENTAL
            anchorElem={containerRef.current}
            menuRef={menuRef}
            targetLineRef={targetLineRef}
            menuComponent={
              <div ref={menuRef} className={dragHandleStyle}>
                ::
              </div>
            }
            targetLineComponent={
              <div ref={targetLineRef} className={targetLineStyle} />
            }
            isOnMenu={(el) => menuRef.current?.contains(el) ?? false}
          />
        )}
      </LexicalComposer>
    </div>
  );
}

export default Editor;
