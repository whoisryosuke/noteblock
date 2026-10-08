import { useRegisterSW } from "../../lib/pwaRegister";
import { css } from "../../../styled-system/css";

const bannerStyle = css({
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 2,
  px: 3,
  py: 2,
  backgroundColor: "blue.4",
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: "blue.7",
  color: "blue.11",
  fontSize: 2,
  fontWeight: "medium",
});

const reloadStyle = css({
  fontWeight: "semibold",
  textDecoration: "underline",
  cursor: "pointer",
});

/**
 * "Update available" prompt for `registerType: "prompt"`: the new worker
 * waits until the user confirms, then activates and reloads.
 */
export default function UpdatePrompt() {
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  if (!needRefresh) return null;

  return (
    <div className={bannerStyle} role="status">
      <span>A new version is available.</span>
      <button
        type="button"
        className={reloadStyle}
        onClick={() => updateServiceWorker(true)}
      >
        Reload
      </button>
    </div>
  );
}
