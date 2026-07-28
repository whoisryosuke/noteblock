import React, { type HTMLProps, type PropsWithChildren } from "react";
import { css, cva, cx, type RecipeVariant } from "../../../styled-system/css";
import { Circle } from "../../../styled-system/jsx";
import type { ColorPalette } from "../../../styled-system/tokens";
import Text from "./Typography/Text";

const badgeStyles = cva({
  base: {
    display: "flex",
    alignItems: "center",
    gap: 1,

    px: 2,
    py: 1,
    borderRadius: 3,

    textDecoration: "none",
  },
  variants: {
    type: {
      solid: {
        bg: "gray.9",
        color: {
          base: "gray.1",
          _hover: "colorPalette.2",
        },
      },
      ghost: {
        color: {
          base: "gray.10",
          _hover: "colorPalette.9",
        },
      },
      outline: {
        color: {
          base: "gray.10",
          _hover: "colorPalette.9",
        },
        borderWidth: "1.5px",
        borderStyle: "solid",
        borderColor: {
          base: "gray.9",
          _hover: "colorPalette.11",
        },
        _motionSafe: {
          transitionProperty: "border-color, color",
          transitionTimingFunction: "ease-in",
          transitionDuration: "slow",
        },
      },
    },
  },
});

type Props = HTMLProps<HTMLSpanElement> &
  Partial<RecipeVariant<typeof badgeStyles>> & {
    color?: ColorPalette;
    circle?: boolean;
  };

const Badge = ({
  type = "outline",
  color = "gray",
  circle,
  className,
  children,
  ...props
}: PropsWithChildren<Props>) => {
  return (
    <span
      className={cx(
        css({ colorPalette: color }),
        badgeStyles({ type }),
        className,
      )}
      {...props}
    >
      {circle && (
        <Circle
          width="2"
          height="2"
          backgroundColor="colorPalette.9"
          colorPalette={color}
        />
      )}
      <Text fontFamily="mono" className={css({ lineHeight: 1 })}>
        {children}
      </Text>
    </span>
  );
};

export default Badge;
