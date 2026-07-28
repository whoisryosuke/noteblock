import React, { type PropsWithChildren } from "react";
import { Box, type BoxProps } from "../../../../styled-system/jsx";

type Props = BoxProps & {};

const Grid = ({ children, ...props }: PropsWithChildren<Props>) => {
  return (
    <Box
      display="grid"
      gridTemplateColumns="repeat(14, minmax(0, 1fr))"
      gap={4}
      padding={4}
      {...props}
    >
      {children}
    </Box>
  );
};

export default Grid;
