import type { errorResponse } from "../lib/request";

export interface RequestResponse<T> {
  success: boolean;
  message: string;
  data?: T | null;
  errors?: errorResponse;
  details?: Record<string, unknown> | null;
}
