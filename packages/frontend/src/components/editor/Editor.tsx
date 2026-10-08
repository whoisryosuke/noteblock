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
import MarkdownPlugin from "./plugins/MarkdownPlugin";
import CalloutTogglePlugin from "./plugins/CalloutTogglePlugin";
import {
  CustomParagraphNode,
  paragraphNodeConfig,
} from "./nodes/ParagraphNode";
import {
  CustomHeading1Node,
  CustomHeading2Node,
  headingNodeConfig,
} from "./nodes/HeadingNode";
import {
  CustomQuoteNode,
  quoteNodeConfig,
} from "./nodes/QuoteNode";
import { CustomCalloutNode } from "./nodes/CalloutNode";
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
  background: "blue.9",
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

const heading1Style = css({
  fontFamily: "heading",
  fontSize: 7,
  fontWeight: "bold",
  lineHeight: "tight",
  color: "gray.12",
});

const heading2Style = css({
  fontFamily: "heading",
  fontSize: 6,
  fontWeight: "semibold",
  lineHeight: "snug",
  color: "gray.12",
});

const quoteStyle = css({
  borderLeftWidth: "2px",
  borderLeftStyle: "solid",
  borderLeftColor: "gray.7",
  pl: 3,
  color: "gray.11",
});

const theme = {
  heading: {
    h1: heading1Style,
    h2: heading2Style,
  },
  quote: quoteStyle,
};

// Catch any errors that occur during Lexical updates and log them
// or throw them as needed. If you don't throw them, Lexical will
// try to recover gracefully without losing user data.
function onError(error: Error) {
  console.error(error);
}

type EditorProps = {
  pageId: string;
};

function Editor({ pageId }: EditorProps) {
  // Maps Block IDs to their order
  const orderMapRef = useRef<Map<string, string>>(new Map());
  const menuRef = useRef<HTMLDivElement | null>(null);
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
    nodes: [
      CustomParagraphNode,
      paragraphNodeConfig,
      CustomHeading1Node,
      CustomHeading2Node,
      headingNodeConfig,
      CustomQuoteNode,
      quoteNodeConfig,
      CustomCalloutNode,
    ],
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
        <MarkdownPlugin />
        <CalloutTogglePlugin />
        <HydratePlugin pageId={pageId} orderMapRef={orderMapRef} />
        <SyncPlugin pageId={pageId} orderMapRef={orderMapRef} />

        {loaded && (
          <DraggableBlockPlugin_EXPERIMENTAL
            // @ts-expect-error - We guarantee this ref exists in `useEffect` using `loaded` state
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
