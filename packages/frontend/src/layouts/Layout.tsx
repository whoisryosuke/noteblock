import AppWrapper from "../components/AppWrapper";
import TopBar from "../components/TopBar/TopBar";
import Content from "../components/ui/Content";
import { ToasterHost } from "../components/ui/Toaster";
import SearchModalProvider from "../components/search/SearchModal";
import "../styles/index.css";
import { type PropsWithChildren } from "react";

type Props = {};

const Layout = ({ children }: PropsWithChildren<Props>) => {
  return (
    <AppWrapper theme="dark">
      <ToasterHost>
        <SearchModalProvider>
          <TopBar />
          <Content>{children}</Content>
        </SearchModalProvider>
      </ToasterHost>
    </AppWrapper>
  );
};

export default Layout;
