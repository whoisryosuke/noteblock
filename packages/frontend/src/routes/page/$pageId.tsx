import { createFileRoute } from "@tanstack/react-router";
import * as React from "react";
import PageScreen from "../../screens/Page/PageScreen";

export const Route = createFileRoute("/page/$pageId")({
  component: HomeComponent,
});

function HomeComponent() {
  const { pageId } = Route.useParams();
  return <PageScreen id={pageId} />;
}
