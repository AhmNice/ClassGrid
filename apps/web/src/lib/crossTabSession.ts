import { useAuthStore } from "../store/auth.store";
import { cancelPendingRequests } from "./axios";
import { clearLocalSessionData, LOGOUT_MARKER } from "./localSession";

export const handleLogoutStorage = (event: StorageEvent) => {
  if (event.key !== LOGOUT_MARKER || event.newValue === null) return;
  clearLocalSessionData();
  cancelPendingRequests();
  useAuthStore.getState().reset();
  window.location.replace("/auth/login");
};
