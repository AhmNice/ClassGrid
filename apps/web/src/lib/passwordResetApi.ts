import api from "./axios";
import type { ActionResult } from "../utils/authUi";

interface ApiResult {
  success?: boolean;
  message?: string;
  errors?: unknown;
}

const postAction = async (
  path: string,
  payload: Record<string, string>,
  fallback: string,
): Promise<ActionResult> => {
  try {
    const { data } = await api.post<ApiResult>(path, payload);
    return {
      success: data.success ?? true,
      message: data.message,
      data: data.errors,
    };
  } catch (error) {
    const response = (error as {
      response?: { data?: ApiResult };
    }).response?.data;
    return {
      success: false,
      message: response?.message ?? fallback,
      data: response?.errors,
    };
  }
};

export const requestPasswordReset = (email: string) =>
  postAction(
    "/auth/forgot-password",
    { email },
    "Could not send the reset link. Try again.",
  );

export const resetPassword = (token: string, newPassword: string) =>
  postAction(
    "/auth/reset-password",
    { token, newPassword },
    "Could not update your password. Try again.",
  );
