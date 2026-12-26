import { WifiLow, WifiOff } from "lucide-react";
import { useEffect, useState } from "react";
import { useNetworkStatus } from "../hooks/useNetworkStatus.ts";

// A slow reading must last this long before we warn, so a brief dip in signal
// doesn't make the banner flicker. Going offline is shown straight away.
const SLOW_DELAY_MS = 3000;

const VIEWS = {
  offline: {
    Icon: WifiOff,
    title: "No internet connection",
    detail: "Your work might not be saved.",
    className: "border-error bg-error-container text-on-error-container",
  },
  slow: {
    Icon: WifiLow,
    title: "Slow connection",
    detail: "Changes may take longer to save.",
    className: "border-warning bg-warning-container text-on-warning-container",
  },
} as const;

const NetworkBanner = () => {
  const status = useNetworkStatus();
  const [slowConfirmed, setSlowConfirmed] = useState(false);

  useEffect(() => {
    if (status !== "slow") return;
    const timer = setTimeout(() => setSlowConfirmed(true), SLOW_DELAY_MS);
    return () => {
      clearTimeout(timer);
      setSlowConfirmed(false);
    };
  }, [status]);

  const shown =
    status === "offline"
      ? "offline"
      : status === "slow" && slowConfirmed
        ? "slow"
        : null;
  const view = shown ? VIEWS[shown] : null;

  return (
    // Always mounted so screen readers notice when a message appears.
    <div role="status" className="sticky top-0 z-60">
      {view && (
        <div
          role={shown === "offline" ? "alert" : undefined}
          className={`flex items-center justify-center gap-space-md border-b-2 px-space-lg py-space-sm text-sm ${view.className}`}
        >
          <view.Icon size={18} aria-hidden="true" className="shrink-0" />
          <p>
            <span className="font-semibold">{view.title}.</span> {view.detail}
          </p>
        </div>
      )}
    </div>
  );
};

export default NetworkBanner;
