import React from "react";
import Sidebar from "../Sidebar/Sidebar";
import { Stack } from "../../../styled-system/jsx";

type Props = {};

const TopBar = (props: Props) => {
  return (
    <Stack alignItems="start" width="100%">
      <Sidebar />
    </Stack>
  );
};

export default TopBar;
