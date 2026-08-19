import React from "react";

type Props = {
  id: string;
};

const PageScreen = ({ id }: Props) => {
  return <div style={{ gridColumn: "span 6" }}>Page: {id}</div>;
};

export default PageScreen;
