import type { PropsWithChildren } from "react";
import Grid from "./ui/Grid/Grid";
// Fonts
import "@fontsource-variable/instrument-sans/wght.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/700.css";
import { Box, Stack } from "../../styled-system/jsx";
import { css, cx } from "../../styled-system/css";

type Props = {
  theme?: "light" | "dark";
  // uiScale?: UIScaleThemes;
};

const AppWrapper = ({ theme, children }: PropsWithChildren<Props>) => {
  return (
    <body className={cx(theme == "dark" ? "dark" : "", css({ bg: "gray.1" }))}>
      <Stack maxW="2560px">{children}</Stack>
    </body>
  );
};

export default AppWrapper;
