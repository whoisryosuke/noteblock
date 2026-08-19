import React, { type PropsWithChildren } from "react";
import { Box } from "../../styled-system/jsx";

type Props = {};

const Container = ({ children }: PropsWithChildren<Props>) => {
  return (
    <Box backgroundColor="gray.1" minHeight="full" maxHeight="full">
      {children}
    </Box>
  );
};

export default Container;
