import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import Layout from "./layouts/Layout.tsx";
import Content from "./components/ui/Content.tsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Layout>
      <Content>
        <App />
      </Content>
    </Layout>
  </StrictMode>,
);
