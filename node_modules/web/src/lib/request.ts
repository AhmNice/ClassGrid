import { isCancel, type AxiosResponse } from "axios";
import toast from "react-hot-toast";
import type { SafeUser } from "../interface/user.dto";

export type ApiResponse<T = unknown> = {
  user: SafeUser | null;
  success: boolean;
  message?: string;
  data?: T;
  result?: T;
  errors?: errorResponse;
  details?: Record<string, unknown> | null;
};
export type errorResponse = {
  field?: string;
  code?: string;
  category?: string;
  message: string;
  details?: Record<string, unknown> | null;
}[];
export type ApiError = {
  message?: string;
  response?: {
    data?: {
      message?: string;
      errors?: errorResponse;
    };
  };
};

type HandleRequestParams<T> = {
  request: () => Promise<AxiosResponse<ApiResponse<T>>>;
  onSuccess?: (data: ApiResponse<T>) => void | Promise<void>;
  onError?: (error: ApiError) => void;
  showToast?: boolean;
};

type HandleRequestResult<T> =
  | { success: true; data: ApiResponse<T> }
  | { success: false; errors?: errorResponse };

export const handleRequest = async <T = unknown>({
  request,
  onSuccess,
  onError,
  showToast = true,
}: HandleRequestParams<T>): Promise<HandleRequestResult<T>> => {
  try {
    const { data } = await request();
    if (!data.success) {
      if (showToast) toast.error(data.message || "something went wrong");
      onError?.(data);
      return { success: false, errors: data.errors };
    }
    if (showToast) toast.success(data.message || "Success");
    await onSuccess?.(data);
    return { success: true, data };
  } catch (error: unknown) {
    if (isCancel(error)) return { success: false };
    const err = error as ApiError;
    console.log(error);
    const errMsg =
      err?.response?.data?.message ||
      "Network error. Please check your connection.";
    if (showToast) toast.error(errMsg);

    onError?.(err);

    return { success: false, errors: err?.response?.data?.errors };
  }
};
