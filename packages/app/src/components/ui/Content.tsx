import React, { type PropsWithChildren } from "react";
import GridColumn from "./Grid/GridColumn";
import { Box, type BoxProps } from "../../../styled-system/jsx";

type Props = BoxProps & {};

const Content = ({ children, ...props }: PropsWithChildren<Props>) => {
  return (
    <Box
      gridColumn={{
        base: "span 14",
        lg: "span 12",
      }}
      display="grid"
      gridTemplateColumns="subgrid"
      alignContent="start"
      gap={4}
      color="gray.12"
      {...props}
    >
      {children}
    </Box>
  );
};

export default Content;
