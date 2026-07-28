import type { PropsWithChildren } from "react";
import Grid from "./ui/Grid/Grid";
// Fonts
import "@fontsource-variable/instrument-sans/wght.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/700.css";

type Props = {
  theme?: "light" | "dark";
  // uiScale?: UIScaleThemes;
};

const AppWrapper = ({ theme, children }: PropsWithChildren<Props>) => {
  return (
    <body className={theme == "dark" ? "dark" : ""}>
      <Grid
        backgroundColor="gray.1"
        maxW="2560px"
        // This element is padded - so accomodate for that. p={4} == 1rem * 2 (top + bottom)
        minHeight="calc(100dvh - 2rem)"
        // isolation="isolate"
      >
        {children}
      </Grid>
    </body>
  );
};

export default AppWrapper;
