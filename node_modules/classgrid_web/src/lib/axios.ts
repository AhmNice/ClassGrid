import axios, { type InternalAxiosRequestConfig } from "axios";
import { useAuthStore } from "../store/auth.store";
import toast from "react-hot-toast";
import { isLocallyLoggedOut, markLocallyLoggedOut } from "./localSession";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:3000/api/v1",
  headers: {
    "Content-Type": "application/json",
  },
});
api.defaults.withCredentials = true;

const pendingRequests = new Set<AbortController>();
const requestControllers = new WeakMap<InternalAxiosRequestConfig, AbortController>();

export const cancelPendingRequests = () => {
  for (const controller of pendingRequests) controller.abort();
  pendingRequests.clear();
};

const forgetRequest = (config?: InternalAxiosRequestConfig) => {
  if (!config) return;
  const controller = requestControllers.get(config);
  if (controller) pendingRequests.delete(controller);
  requestControllers.delete(config);
};

api.interceptors.request.use(
  (config) => {
    if (!config.signal && config.url !== "/auth/logout" && config.url !== "/auth/login") {
      const controller = new AbortController();
      config.signal = controller.signal;
      pendingRequests.add(controller);
      requestControllers.set(config, controller);
    }
    return config;
  },
  undefined,
  { synchronous: true },
);

const publicRoutes = [
  "/",
  "/auth/login",
  "/auth/forgot-password",
  "/auth/verify-otp",
  "/auth/reset-password",
];
api.interceptors.response.use(
  (response) => {
    forgetRequest(response.config);
    return response;
  },
  (error) => {
    forgetRequest(error.config);
    if (axios.isCancel(error)) return Promise.reject(error);
    const status = error?.response?.status;
    const message = error?.response?.data?.message || "An error occurred";
    const currentPath = window.location.pathname;

    // Unauthorized access - token might be expired or invalid
    if (status === 401) {
      if (error.config?.url === "/auth/logout" || error.config?.url === "/auth/login") {
        return Promise.reject(error);
      }
      if (!publicRoutes.includes(currentPath) && !isLocallyLoggedOut()) {
        markLocallyLoggedOut();
        cancelPendingRequests();
        useAuthStore.getState().reset();
        window.location.replace("/auth/login");
      }
      return Promise.reject(error);
    }

    if (status === 403) {
      toast.error(
        message || "You don't have permission to perform this action.",
      );
    }
    return Promise.reject(error);
  },
);

export default api;
