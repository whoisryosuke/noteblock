import type {
  ButtonHTMLAttributes,
  DetailedHTMLProps,
  PropsWithChildren,
} from "react";
import { sva } from "../../../../styled-system/css";

const styles = sva({
  className: "button-group",
  slots: ["root", "button"],
  base: {
    root: {
      display: "flex",
      flexDirection: "row",
      gap: 0,
      margin: 0,
      outline: "0",
      backgroundColor: "gray.1",
      p: 1,
      borderWidth: "1.5px",
      borderStyle: "solid",
      borderColor: "gray.11",
      borderRadius: "3",
    },
    button: {
      py: 1,
      px: 2,
      backgroundColor: "gray.1",
      color: "gray.11",
      borderRadius: "3",
      borderWidth: "1.5px",
      borderStyle: "solid",
      borderColor: "gray.1",

      fontFamily: "mono",
      fontWeight: "500",
      fontSize: {
        base: "2",
        xl: "4",
      },

      _hover: {
        borderColor: "gray.9",
      },
      _motionSafe: {
        transitionProperty: "border-color",
        transitionTimingFunction: "ease-in",
        transitionDuration: "slow",
      },
    },
  },
  variants: {
    selected: {
      true: {
        button: {
          borderColor: "gray.11",
        },
      },
    },
  },
});

type Props = {};
type ButtonItemProps = DetailedHTMLProps<
  ButtonHTMLAttributes<HTMLButtonElement>,
  HTMLButtonElement
> & {
  selected?: boolean;
};

const ButtonRoot = (props: PropsWithChildren<Props>) => {
  const classes = styles({});
  return <div className={classes.root} {...props} />;
};
const ButtonItem = ({
  selected,
  ...props
}: PropsWithChildren<ButtonItemProps>) => {
  const classes = styles({
    selected,
  });
  return <button className={classes.button} {...props} />;
};

const ButtonGroup = {
  Root: ButtonRoot,
  Button: ButtonItem,
};

export default ButtonGroup;
