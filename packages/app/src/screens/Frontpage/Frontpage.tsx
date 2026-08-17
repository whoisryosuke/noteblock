import React from "react";
import Content from "../../components/ui/Content";
import Text from "../../components/ui/Typography/Text";
import GridColumn from "../../components/ui/Grid/GridColumn";
import Badge from "../../components/ui/Badge";
import APITest from "../../components/debug/APITest";

type Props = {};

const Frontpage = (props: Props) => {
  return (
    <Content>
      <APITest />
      <GridColumn col={6}>
        <Text>The note app</Text>
      </GridColumn>
      <GridColumn col={1}>
        <Badge circle color="blue">
          Badge
        </Badge>
      </GridColumn>
    </Content>
  );
};

export default Frontpage;
