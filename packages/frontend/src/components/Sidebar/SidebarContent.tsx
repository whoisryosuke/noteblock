import { BiSearch } from "react-icons/bi";
import { useSearchModal } from "../../hooks/useSearchModal";
import { css } from "../../../styled-system/css";
import SidebarPages from "./modules/SidebarPages";

const searchButtonStyle = css({
  display: "flex",
  alignItems: "center",
  gap: 2,
  width: "100%",
  px: 2,
  py: 1,
  mb: 2,
  borderRadius: 2,
  color: "gray.11",
  cursor: "pointer",
  textAlign: "start",
  "@media (hover: none)": { minHeight: 11 },
  _hover: { backgroundColor: "gray.3", color: "gray.12" },
});

const SidebarContent = () => {
  const { openSearch } = useSearchModal();
  return (
    <div>
      <button type="button" className={searchButtonStyle} onClick={openSearch}>
        <BiSearch aria-hidden="true" /> Search
      </button>
      <SidebarPages />
    </div>
  );
};

export default SidebarContent;
