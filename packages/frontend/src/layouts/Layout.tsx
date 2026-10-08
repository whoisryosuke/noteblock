import AppWrapper from "../components/AppWrapper";
import TopBar from "../components/TopBar/TopBar";
import Content from "../components/ui/Content";
import { ToasterHost } from "../components/ui/Toaster";
import "../styles/index.css";
import { type PropsWithChildren } from "react";

type Props = {};

const Layout = ({ children }: PropsWithChildren<Props>) => {
  return (
    <AppWrapper theme="dark">
      <ToasterHost>
        <TopBar />
        <Content>{children}</Content>
      </ToasterHost>
    </AppWrapper>
  );
};

export default Layout;
