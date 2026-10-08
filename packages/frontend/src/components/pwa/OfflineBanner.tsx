import { useEffect, useState } from "react";
import { css } from "../../../styled-system/css";

const bannerStyle = css({
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 2,
  px: 3,
  py: 2,
  backgroundColor: "amber.3",
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: "amber.7",
  color: "amber.11",
  fontSize: 2,
  fontWeight: "medium",
});

/**
 * Offline banner: the shell is cached and usable offline, but API traffic
 * is never cached (v1 has no offline editing), so say so plainly instead
 * of failing silently.
 */
export default function OfflineBanner() {
  const [online, setOnline] = useState(() =>
    typeof navigator === "undefined" ? true : navigator.onLine,
  );

  useEffect(() => {
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  if (online) return null;

  return (
    <div className={bannerStyle} role="status">
      You&apos;re offline — changes won&apos;t sync until you reconnect.
    </div>
  );
}
