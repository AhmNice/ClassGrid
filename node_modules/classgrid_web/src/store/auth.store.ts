import type { SafeUser } from "../interface/user.dto";
import { create } from "zustand";
import { handleRequest } from "../lib/request";
import api, { cancelPendingRequests } from "../lib/axios";
import {
  clearLocalSessionData,
  clearLogoutMarker,
  isLocallyLoggedOut,
  markLocallyLoggedOut,
} from "../lib/localSession";

interface AuthState {
  user: SafeUser | null;
  loading: boolean;
  error: string | null;
  isAuthenticating: boolean;
  isAuthenticated: boolean;
}
interface AuthResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: SafeUser | null | T;
}

interface LoginPayload {
  email: string;
  password: string;
}

let authRequestVersion = 0;
let loginInProgress = false;
let logoutInProgress = false;

const initialState: AuthState = {
  user: null,
  loading: false,
  error: null,
  isAuthenticating: true,
  isAuthenticated: false,
};

interface AuthActions {
  login: (payload: LoginPayload) => Promise<AuthResponse>;
  logout: () => Promise<void>;
  authenticate: () => Promise<void>;
  updateProfile: (
    payload: Pick<SafeUser, "firstName" | "lastName" | "email">,
  ) => Promise<AuthResponse<SafeUser>>;
  changePassword: (payload: {
    currentPassword: string;
    newPassword: string;
  }) => Promise<AuthResponse>;
  reset: () => void;
}

export const useAuthStore = create<AuthState & AuthActions>((set) => ({
  ...initialState,
  login: async (payload: LoginPayload) => {
    const requestVersion = ++authRequestVersion;
    loginInProgress = true;
    const response: AuthResponse = { success: false, message: "Login failed" };
    set({ loading: true, error: null });
    await handleRequest({
      request: () => api.post("/auth/login", payload),
      onSuccess: ({ data }) => {
        if (requestVersion !== authRequestVersion) return;
        clearLogoutMarker();
        set({
          user: data as SafeUser,
          isAuthenticated: true,
          loading: false,
          isAuthenticating: false,
        });
        response.success = true;
        response.message = "Login successful";
      },
      onError: (error) => {
        if (requestVersion !== authRequestVersion) return;
        set({
          isAuthenticating: false,
          error: error.response?.data?.message || "Login failed",
          loading: false,
        });
        response.success = false;
        response.message = error.response?.data?.message || "Login failed";
      },
    }).finally(() => {
      loginInProgress = false;
    });
    return response;
  },
  logout: async () => {
    if (logoutInProgress) return;
    logoutInProgress = true;
    authRequestVersion += 1;
    markLocallyLoggedOut();
    cancelPendingRequests();
    set({ ...initialState, isAuthenticating: true, loading: true });
    let confirmed = false;
    try {
      await api.post("/auth/logout", undefined, { timeout: 15000 });
      confirmed = true;
    } catch (error: unknown) {
      // The local session must end even when server revocation cannot be confirmed.
      if (import.meta.env.DEV) console.error("Logout could not be confirmed", error);
    } finally {
      clearLocalSessionData();
      logoutInProgress = false;
      window.location.replace(
        confirmed ? "/auth/login" : "/auth/login?logout=unconfirmed",
      );
    }
  },
  authenticate: async () => {
    if (logoutInProgress || loginInProgress) return;
    const requestVersion = authRequestVersion;
    if (isLocallyLoggedOut()) {
      set({ ...initialState, isAuthenticating: false });
      return;
    }
    set({ isAuthenticating: true, error: null });
    await handleRequest({
      request: () => api.get("/auth/me"),
      onSuccess: (response) => {
        if (requestVersion !== authRequestVersion) return;
        const { data } = response;
        set({
          user: data as SafeUser,
          isAuthenticated: true,
          isAuthenticating: false,
        });
      },
      onError: (error) => {
        if (requestVersion !== authRequestVersion) return;
        set({
          user: null,
          isAuthenticated: false,
          isAuthenticating: false,
          error: error.response?.data?.message || "Authentication failed",
        });
      },
      showToast: false,
    });
  },
  updateProfile: async (payload) => {
    const requestVersion = authRequestVersion;
    const result: AuthResponse<SafeUser> = {
      success: false,
      message: "Could not update your profile",
    };
    await handleRequest<SafeUser>({
      request: () => api.patch("/auth/profile", payload),
      onSuccess: ({ data, message }) => {
        if (requestVersion !== authRequestVersion) return;
        if (data) set({ user: data });
        result.success = true;
        result.message = message ?? "Profile updated";
        result.data = data;
      },
      onError: (error) => {
        result.message =
          error.response?.data?.message ?? "Could not update your profile";
      },
    });
    return result;
  },
  changePassword: async (payload) => {
    const result: AuthResponse = {
      success: false,
      message: "Could not update your password",
    };
    await handleRequest({
      request: () => api.post("/auth/change-password", payload),
      onSuccess: ({ message }) => {
        result.success = true;
        result.message = message ?? "Password updated";
      },
      onError: (error) => {
        result.message =
          error.response?.data?.message ?? "Could not update your password";
      },
    });
    return result;
  },
  reset: () => {
    authRequestVersion += 1;
    set({ ...initialState, isAuthenticating: false });
  },
}));
