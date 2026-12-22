export const LOGOUT_MARKER = "classgrid-logged-out";

export const isLocallyLoggedOut = (): boolean => {
  try {
    return localStorage.getItem(LOGOUT_MARKER) !== null;
  } catch {
    return false;
  }
};

export const clearLocalSessionData = (): void => {
  try {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("activeTimetableGenerationId");
  } catch {
    // Storage may be unavailable in private browsing.
  }
  try {
    sessionStorage.removeItem("redirect_to");
  } catch {
    // In-memory authentication state is still cleared.
  }
};

export const markLocallyLoggedOut = (): void => {
  clearLocalSessionData();
  try {
    localStorage.setItem(LOGOUT_MARKER, `${Date.now()}-${Math.random()}`);
  } catch {
    // In-memory authentication state is still cleared.
  }
};

export const clearLogoutMarker = (): void => {
  try {
    localStorage.removeItem(LOGOUT_MARKER);
  } catch {
    // Storage may be unavailable in private browsing.
  }
};
