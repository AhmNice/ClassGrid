import { useEffect, useRef } from "react";
import { useAuthStore } from "../store/auth.store";
import { handleLogoutStorage } from "../lib/crossTabSession";

const MIN_GAP_MS = 9_000;
const INTERVAL_MS = 5 * 60 * 1000;

const SessionChecker = () => {
  const isCheckingRef = useRef(false);
  const lastCheckRef = useRef(0);
  const authenticate = useAuthStore((s) => s.authenticate);

  useEffect(() => {
    const performSessionCheck = async () => {
      if (
        isCheckingRef.current ||
        Date.now() - lastCheckRef.current < MIN_GAP_MS
      )
        return;
      isCheckingRef.current = true;
      lastCheckRef.current = Date.now();

      try {
        await authenticate();
      } catch (error) {
        console.error("Error during session check:", error);
      } finally {
        isCheckingRef.current = false;
      }
    };

    performSessionCheck();
    const interval = setInterval(performSessionCheck, INTERVAL_MS);
    window.addEventListener("storage", handleLogoutStorage);
    window.addEventListener("focus", performSessionCheck);

    return () => {
      clearInterval(interval);
      window.removeEventListener("storage", handleLogoutStorage);
      window.removeEventListener("focus", performSessionCheck);
    };
  }, [authenticate]);

  return null;
};

export default SessionChecker;
