import React, { type HTMLProps } from "react";
import { text, type TextVariantProps } from "../../../../styled-system/recipes";
import { css, cx } from "../../../../styled-system/css";

type Props = HTMLProps<HTMLParagraphElement & HTMLSpanElement> &
  TextVariantProps & {
    as?: "p" | "span";
  };

const Text = ({
  as: ComponentName = "p",
  fontFamily = "body",
  className,
  ...props
}: Props) => {
  return (
    <ComponentName className={cx(text({ fontFamily }), className)} {...props} />
  );
};

export default Text;
