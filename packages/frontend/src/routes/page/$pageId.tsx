import { createFileRoute } from "@tanstack/react-router";
import * as React from "react";

export const Route = createFileRoute("/page/$pageId")({
  component: HomeComponent,
});

function HomeComponent() {
  const { pageId } = Route.useParams();
  return (
    <div className="p-2">
      <h3>Page: {pageId}</h3>
    </div>
  );
}
