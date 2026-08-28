import React from "react";
import Editor from "../../components/editor/Editor";

type Props = {
  id: string;
};

const PageContent = ({ id }: Props) => {
  // Get blocks by page ID

  // Render blocks

  // Render blocks (above) + empty block

  return (
    <div>
      <Editor pageId={id} />
    </div>
  );
};

export default PageContent;
