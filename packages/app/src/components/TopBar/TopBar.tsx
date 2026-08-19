import React from "react";
import { Stack } from "../../../styled-system/jsx";
import Sidebar from "../Sidebar/Sidebar";

type Props = {};

const TopBar = (props: Props) => {
  return (
    <Stack alignItems="start" width="100%">
      <Sidebar />
    </Stack>
  );
};

export default TopBar;
