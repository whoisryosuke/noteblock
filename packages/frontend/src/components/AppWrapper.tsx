import { useEffect, type PropsWithChildren } from "react";
// Fonts
import "@fontsource-variable/instrument-sans/wght.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/700.css";
import { Stack } from "../../styled-system/jsx";

type Props = {
  theme?: "light" | "dark";
  // uiScale?: UIScaleThemes;
};

const AppWrapper = ({ theme, children }: PropsWithChildren<Props>) => {
  useEffect(() => {
    if (theme) {
      document.getElementsByTagName("body")[0].classList.add(theme);
    } else {
      document.getElementsByTagName("body")[0].classList.add("dark");
    }
  }, [theme]);

  return <Stack maxW="2560px">{children}</Stack>;
};

export default AppWrapper;
