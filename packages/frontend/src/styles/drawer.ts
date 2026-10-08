import { sva } from "../../styled-system/css";

export const drawerRecipe = sva({
  slots: [
    "trigger",
    "backdrop",
    "content",
    "viewport",
    "popup",
    "title",
    "description",
    "close",
  ],
  base: {
    trigger: {
      py: 4,
      px: 2,

      display: "flex",
      height: "2",
      alignItems: "center",
      justifyContent: "center",
      borderWidth: "1.5px",
      borderColor: "gray.6",
      bg: "gray.2",
      color: "gray.11",
      borderRadius: 2,
      fontSize: 4,
      lineHeight: "none",
      whiteSpace: "nowrap",
      fontWeight: "normal",
      userSelect: "none",
      _hover: {
        "&:not([data-disabled])": {
          bg: "gray.1",
        },
      },
      _active: {
        "&:not([data-disabled])": {
          bg: "gray.2",
        },
      },
      _disabled: {
        borderColor: "gray.5",
        color: "gray.5",
      },
      _focusVisible: {
        outlineWidth: "2px",
        outlineOffset: "-1px",
        outlineColor: "gray.9",
      },
    },
    content: {
      display: "flex",
      flexDirection: "column",
    },
    backdrop: {
      "--bleed": "3rem",
      position: "fixed",
      inset: 0,
      minHeight: "100dvh",
      bg: "rgba(0,0,0,0.5)",
      opacity:
        "calc(var(--backdrop-opacity) * (1 - var(--drawer-swipe-progress)))",
      transitionProperty: "opacity",
      transitionDuration: "450ms",
      transitionTimingFunction: "cubic-bezier(0.32, 0.72, 0, 1)",

      "&[data-swiping]": {
        transitionDuration: "0ms",
      },
      "&[data-ending-style]": {
        opacity: 0,
        transitionDuration: "calc(var(--drawer-swipe-strength) * 400ms)",
      },

      "&[data-starting-style]": {
        opacity: 0,
      },
    },
    viewport: {
      "--viewport-padding": "0px",
      position: "fixed",
      inset: 0,
      display: "flex",
      alignItems: "stretch",
      justifyContent: "flex-end",
      padding: "var(--viewport-padding)",
    },
    popup: {
      "--bleed": "3rem",
      height: "100%",
      width: {
        base: "100%",
        md: "calc(20rem + 3rem)",
      },
      maxWidth: "calc(100vw - 3rem + 3rem)",
      borderLeftWidth: "1px",
      borderColor: "gray.9",
      bg: "gray.2",
      py: 6,
      px: 4,
      color: "gray.9",
      outline: "none",
      boxShadow: "0.25rem 0.25rem 0.5rem rgba(0,0,0,0.5)",
      overflowY: "auto",
      overscrollBehavior: "contain",
      touchAction: "auto",
      transform: "translateX(var(--drawer-swipe-movement-x))",
      transitionProperty: "transform",
      transitionDuration: "450ms",
      transitionTimingFunction: "cubic-bezier(0.32, 0.72, 0, 1)",
      "&[data-swiping]": {
        userSelect: "none",
      },
      "&[data-ending-style]": {
        transitionDuration: "calc(var(--drawer-swipe-strength) * 400ms)",
      },
      "&[data-starting-style], &[data-ending-style]": {
        transform:
          "translateX(calc(100% - var(--bleed) + var(--viewport-padding) + 2px))",
      },
    },
    title: {
      fontFamily: "mono",
      color: "gray.11",
      lineHeight: "100%",
    },
    description: {
      marginBottom: "6",
      fontSize: "3",
      color: "gray.6",
    },
    close: {
      display: "flex",
      position: "fixed",
      top: 2,
      right: 2,

      p: 2,
      borderRadius: 4,
      bg: "transparent",
      borderWidth: "1.5px",
      borderStyle: "solid",
      "@media (hover: none)": { minWidth: 11, minHeight: 11 },
      borderColor: {
        base: "gray.5",
        _hover: "gray.7",
      },
      color: {
        base: "gray.11",
        _hover: "gray.12",
      },
    },
  },
  variants: {
    direction: {
      left: {
        trigger: {
          left: 2,
          right: "auto",
        },
        viewport: {
          justifyContent: "flex-start",
        },
        popup: {
          borderLeftWidth: "0",
          borderRightWidth: "1px",
          // For left, we want to translate towards negative 100%
          transform: "translateX(var(--drawer-swipe-movement-x))",
          "&[data-ending-style]": {
            transitionDuration: "calc(var(--drawer-swipe-strength) * 400ms)",
          },
          "&[data-starting-style], &[data-ending-style]": {
            transform:
              "translateX(calc(-100% + var(--bleed) - var(--viewport-padding) - 2px))",
          },
        },
      },
    },
  },
});
