import React, { type HTMLProps } from "react";
import { text } from "../../../../styled-system/recipes";
import { css, cx } from "../../../../styled-system/css";

const textStyles = css({
  color: "gray.12",
  marginBottom: 2,
});

type Props = HTMLProps<HTMLParagraphElement> & {
  as?: "p";
};

const Paragraph = ({ className, ...props }: Props) => {
  return <p className={cx(text(), textStyles, className)} {...props} />;
};

export default Paragraph;
