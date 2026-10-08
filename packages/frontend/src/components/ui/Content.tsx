import { type PropsWithChildren } from "react";
import {
  Stack,
  type StackProps,
} from "../../../styled-system/jsx";

type Props = StackProps & {};

const Content = ({ children, ...props }: PropsWithChildren<Props>) => {
  return (
    <Stack flex={1} color="gray.12" {...props}>
      {children}
    </Stack>
  );
};

export default Content;
