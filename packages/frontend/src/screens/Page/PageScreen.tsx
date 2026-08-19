import React from "react";
import Heading from "../../components/ui/Typography/Heading";
import PageContent from "./PageContent";

type Props = {
  id: string;
};

const PageScreen = ({ id }: Props) => {
  return (
    <div style={{ gridColumn: "span 6" }}>
      <Heading>Page: {id}</Heading>

      <PageContent id={id} />
    </div>
  );
};

export default PageScreen;
