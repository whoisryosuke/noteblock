import Sidebar from "../Sidebar/Sidebar";
import { Stack } from "../../../styled-system/jsx";

const TopBar = () => {
  return (
    <Stack alignItems="start" width="100%">
      <Sidebar />
    </Stack>
  );
};

export default TopBar;
