import AppWrapper from "../components/AppWrapper";
import TopBar from "../components/TopBar/TopBar";
import Content from "../components/ui/Content";
import "../styles/index.css";
import React, { type PropsWithChildren } from "react";

type Props = {};

const Layout = ({ children }: PropsWithChildren<Props>) => {
  return (
    <AppWrapper theme="dark">
      <TopBar />
      <Content>{children}</Content>
    </AppWrapper>
  );
};

export default Layout;
