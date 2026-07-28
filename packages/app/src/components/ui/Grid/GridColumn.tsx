import React, { type PropsWithChildren } from "react";
import { Box, type BoxProps } from "../../../../styled-system/jsx";

type Props = BoxProps & {
  col: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14;
};

const GridColumn = ({ col, children, ...props }: PropsWithChildren<Props>) => {
  return (
    <Box style={{ gridColumn: `span ${col}` }} {...props}>
      {children}
    </Box>
  );
};

export default GridColumn;
