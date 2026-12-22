import { useEffect, useRef } from "react";
import { useAuthStore } from "../store/auth.store";
import { handleLogoutStorage } from "../lib/crossTabSession";

const SessionChecker = () => {
  const isCheckingRef = useRef<boolean>(false);
  const authenticate = useAuthStore((s) => s.authenticate);

  useEffect(() => {
    window.addEventListener("storage", handleLogoutStorage);
    const performSessionCheck = async () => {
      if (isCheckingRef.current) return;
      isCheckingRef.current = true;

      try {
        await authenticate();
      } catch (error) {
        console.error("Error during session check:", error);
      } finally {
        isCheckingRef.current = false;
      }
    };

    performSessionCheck();
    const interval = setInterval(() => performSessionCheck(), 5 * 60 * 1000);
    return () => {
      clearInterval(interval);
      window.removeEventListener("storage", handleLogoutStorage);
    };
  }, [authenticate]);

  return null;
};

export default SessionChecker;
