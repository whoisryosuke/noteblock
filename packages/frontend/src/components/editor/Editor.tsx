import { useEffect, useRef, useState } from "react";

import { AutoFocusPlugin } from "@lexical/react/LexicalAutoFocusPlugin";
import {
  LexicalComposer,
  type InitialConfigType,
} from "@lexical/react/LexicalComposer";
import { RichTextPlugin } from "@lexical/react/LexicalRichTextPlugin";
import { ContentEditable } from "@lexical/react/LexicalContentEditable";
import { HistoryPlugin } from "@lexical/react/LexicalHistoryPlugin";
import { LexicalErrorBoundary } from "@lexical/react/LexicalErrorBoundary";
import BlockHandlePlugin from "./plugins/BlockHandlePlugin";
import SlashMenuPlugin from "./plugins/SlashMenuPlugin";
import SyncPlugin from "./plugins/SyncPlugin";
import HydratePlugin from "./plugins/HydratePlugin";
import MarkdownPlugin from "./plugins/MarkdownPlugin";
import CalloutTogglePlugin from "./plugins/CalloutTogglePlugin";
import CodeHighlightPlugin from "./plugins/CodeHighlightPlugin";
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
import { CodeHighlightNode } from "@lexical/code";
import {
  CustomCodeNode,
  codeNodeConfig,
} from "./nodes/CodeNode";
import { CustomChildPageNode } from "./nodes/ChildPageNode";
import { css } from "../../../styled-system/css";

const containerStyle = css({
  position: "relative",
  pl: 6,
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

const codeStyle = css({
  display: "block",
  fontFamily: "mono",
  fontSize: 2,
  backgroundColor: "gray.3",
  color: "gray.12",
  borderRadius: 3,
  p: 3,
  overflowX: "auto",
});

const codeHighlightTheme: Record<string, string> = {
  atrule: css({ color: "teal.11" }),
  boolean: css({ color: "orange.11" }),
  builtin: css({ color: "teal.11" }),
  "class-name": css({ color: "teal.11" }),
  comment: css({ color: "gray.9" }),
  function: css({ color: "violet.11" }),
  keyword: css({ color: "blue.11" }),
  number: css({ color: "orange.11" }),
  operator: css({ color: "gray.11" }),
  property: css({ color: "teal.11" }),
  punctuation: css({ color: "gray.10" }),
  regex: css({ color: "red.11" }),
  selector: css({ color: "green.11" }),
  string: css({ color: "green.11" }),
  tag: css({ color: "red.11" }),
};

const theme = {
  heading: {
    h1: heading1Style,
    h2: heading2Style,
  },
  quote: quoteStyle,
  code: codeStyle,
  codeHighlight: codeHighlightTheme,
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
  const containerRef = useRef(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (containerRef.current) {
      setLoaded(true);
    }
  }, []); // Runs once after the component mounts

  // Touch drag-and-drop (P6.3): HTML5 DnD is mouse-only (and missing on
  // older mobile browsers), which the drag plugin is built on. Shim it
  // with long-press-to-drag, loaded lazily and only on touch devices so
  // desktop bundles and behavior are untouched. No unit test: this path
  // needs real touch events (covered by the manual touch script).
  useEffect(() => {
    const coarse =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(hover: none)").matches;
    if (!coarse && !("ontouchstart" in window)) return;
    let cancelled = false;
    import("mobile-drag-drop")
      .then(({ polyfill }) => {
        if (!cancelled) polyfill({ holdToDrag: 350 });
      })
      .catch(() => {
        // Drag stays mouse-only; the menu remains fully usable by touch.
      });
    return () => {
      cancelled = true;
    };
  }, []);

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
      CustomCodeNode,
      CodeHighlightNode,
      codeNodeConfig,
      CustomChildPageNode,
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
        <CodeHighlightPlugin />
        <SlashMenuPlugin />
        <HydratePlugin pageId={pageId} orderMapRef={orderMapRef} />
        <SyncPlugin pageId={pageId} orderMapRef={orderMapRef} />

        {loaded && (
          <BlockHandlePlugin
            // @ts-expect-error - We guarantee this ref exists in `useEffect` using `loaded` state
            anchorElem={containerRef.current}
          />
        )}
      </LexicalComposer>
    </div>
  );
}

export default Editor;
