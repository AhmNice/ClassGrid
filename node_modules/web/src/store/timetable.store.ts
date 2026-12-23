import { create } from "zustand";
import type { RequestResponse } from "../interface/common.interface";
import type {
  ITimetable,
  ITimetableCreate,
  ITimetableListItem,
  ITimetableListQuery,
} from "../interface/timetable.interface";
import { handleRequest } from "../lib/request";
import type { ApiError } from "../lib/request";
import api from "../lib/axios";

interface storeState {
  loading: boolean;
  error: string | null;
  publishErrors: PublishValidationError[];
  timeTables: ITimetableListItem[];
  /** The single timetable currently loaded by id (editor/viewer). */
  currentTimetable: ITimetable | null;
}

export interface PublishValidationError {
  code: string;
  category: string;
  message: string;
  details?: { assignmentId?: string; scheduled?: number; required?: number };
}

interface storeAction {
  getTimeTables: (
    params: ITimetableListQuery,
  ) => Promise<RequestResponse<ITimetableListItem[]>>;
  getTimeTablebyId: (id: string) => Promise<RequestResponse<ITimetable>>;
  createTimetable: (
    data: ITimetableCreate,
  ) => Promise<RequestResponse<ITimetable>>;
  publishTimetable: (id: string) => Promise<RequestResponse<ITimetable>>;
  archiveTimetable: (id: string) => Promise<RequestResponse<ITimetable>>;
  duplicateTimetable: (
    id: string,
    name: string,
  ) => Promise<RequestResponse<ITimetable>>;
  resetErrorState: () => void;
}

const initialState: storeState = {
  loading: false,
  error: null,
  publishErrors: [],
  timeTables: [],
  currentTimetable: null,
};

const ENDPOINT = "/timetables";

const FETCH_ERROR = "Could not load timetables. Try again.";
const FETCH_BY_ID_ERROR = "Could not load the timetable. Try again.";
const CREATE_ERROR = "Could not create the timetable. Try again.";
const PUBLISH_ERROR = "Could not publish the timetable. Try again.";
const ARCHIVE_ERROR = "Could not archive the timetable. Try again.";
const DUPLICATE_ERROR = "Could not duplicate the timetable. Try again.";

const resolveError = (
  error: ApiError,
  fallback: string,
): { message: string; errors?: import("../lib/request").errorResponse } => {
  const body = error?.response?.data;
  return { message: body?.message ?? fallback, errors: body?.errors };
};

export const useTimetableStore = create<storeState & storeAction>((set) => ({
  ...initialState,

  /* ------------------------------- list ---------------------------------- */

  getTimeTables: async (params) => {
    const result: RequestResponse<ITimetableListItem[]> = {
      success: false,
      message: "",
    };
    set({ loading: true, error: null });

    await handleRequest<ITimetableListItem[]>({
      request: () => api.get(ENDPOINT, { params }),
      onSuccess: (response) => {
        const raw = Array.isArray(response.data) ? response.data : [];
        set({ timeTables: raw, loading: false, error: null });
        result.success = true;
        result.message = (response.message as string) ?? "";
        result.data = raw;
      },
      onError: (error) => {
        const { message } = resolveError(error, FETCH_ERROR);
        set({ error: message, loading: false });
        result.success = false;
        result.message = message;
      },
      showToast: false,
    });

    return result;
  },

  /* --------------------------- get one by id ----------------------------- */

  getTimeTablebyId: async (id) => {
    const result: RequestResponse<ITimetable> = {
      success: false,
      message: FETCH_BY_ID_ERROR,
    };
    set({ loading: true, error: null });

    await handleRequest<ITimetable>({
      request: () => api.get(`${ENDPOINT}/${id}`),
      onSuccess: (response) => {
        if (!response.data) {
          set({ loading: false });
          result.success = false;
          result.message = FETCH_BY_ID_ERROR;
          return;
        }
        set({
          currentTimetable: response.data,
          loading: false,
          error: null,
        });
        result.success = true;
        result.message = (response.message as string) ?? "";
        result.data = response.data;
      },
      onError: (error) => {
        const { message } = resolveError(error, FETCH_BY_ID_ERROR);
        set({ error: message, loading: false });
        result.success = false;
        result.message = message;
      },
      showToast: false,
    });

    return result;
  },

  /* ------------------------------ create --------------------------------- */

  createTimetable: async (data) => {
    const result: RequestResponse<ITimetable> = {
      success: false,
      message: CREATE_ERROR,
    };
    set({ loading: true, error: null });

    await handleRequest<ITimetable>({
      request: () => api.post(ENDPOINT, data),
      onSuccess: (response) => {
        if (!response.data) {
          set({ loading: false });
          result.success = false;
          result.message = CREATE_ERROR;
          return;
        }
        set({ loading: false, error: null });
        result.success = true;
        result.message = response.message ?? "Timetable created";
        result.data = response.data;
      },
      onError: (error) => {
        const { message, errors } = resolveError(error, CREATE_ERROR);
        set({ error: message, loading: false });
        result.success = false;
        result.message = message;
        result.errors = errors;
      },
      showToast: true,
    });

    return result;
  },

  /* ------------------------------ publish -------------------------------- */

  publishTimetable: async (id) => {
    const result: RequestResponse<ITimetable> = {
      success: false,
      message: PUBLISH_ERROR,
    };
    set({ loading: true, error: null, publishErrors: [] });

    await handleRequest<ITimetable>({
      request: () => api.post(`${ENDPOINT}/${id}/publish`),
      onSuccess: (response) => {
        if (!response.data) {
          set({ loading: false });
          result.success = false;
          result.message = PUBLISH_ERROR;
          return;
        }
        // Keep the editor's `currentTimetable` in sync if it's the same record.
        set((state) => ({
          loading: false,
          error: null,
          currentTimetable:
            state.currentTimetable?.id === response.data!.id
              ? response.data!
              : state.currentTimetable,
        }));
        result.success = true;
        result.message = response.message ?? "Timetable published";
        result.data = response.data;
      },
      onError: (error) => {
        const { message } = resolveError(error, PUBLISH_ERROR);
        const errors = error.response?.data?.errors;
        const publishErrors: PublishValidationError[] = Array.isArray(errors)
          ? errors.filter(isPublishValidationError)
          : [];
        set({ error: message, publishErrors, loading: false });
        result.success = false;
        result.message = message;
        result.errors = publishErrors;
      },
      showToast: true,
    });

    return result;
  },

  /* ------------------------------ archive -------------------------------- */

  archiveTimetable: async (id) => {
    const result: RequestResponse<ITimetable> = {
      success: false,
      message: ARCHIVE_ERROR,
    };
    set({ loading: true, error: null });

    await handleRequest<ITimetable>({
      request: () => api.patch(`${ENDPOINT}/${id}/archive`),
      onSuccess: (response) => {
        if (!response.data) {
          set({ loading: false });
          result.success = false;
          result.message = ARCHIVE_ERROR;
          return;
        }
        // Keep the editor's `currentTimetable` in sync if it's the same record.
        set((state) => ({
          loading: false,
          error: null,
          currentTimetable:
            state.currentTimetable?.id === response.data!.id
              ? response.data!
              : state.currentTimetable,
        }));
        result.success = true;
        result.message = response.message ?? "Timetable archived";
        result.data = response.data;
      },
      onError: (error) => {
        const { message } = resolveError(error, ARCHIVE_ERROR);
        set({ error: message, loading: false });
        result.success = false;
        result.message = message;
      },
      showToast: true,
    });

    return result;
  },
  duplicateTimetable: async (id, name) => {
    const result: RequestResponse<ITimetable> = {
      success: false,
      message: DUPLICATE_ERROR,
    };
    set({ loading: true, error: null });

    await handleRequest<ITimetable>({
      request: () => api.post(`${ENDPOINT}/${id}/duplicate`, { name }),
      onSuccess: (response) => {
        if (!response.data) {
          set({ loading: false });
          result.success = false;
          result.message = DUPLICATE_ERROR;
          return;
        }
        set({ loading: false, error: null });
        result.success = true;
        result.message = response.message ?? "Timetable duplicated";
        result.data = response.data;
      },
      onError: (error) => {
        const { message, errors } = resolveError(error, DUPLICATE_ERROR);
        set({ error: message, loading: false });
        result.success = false;
        result.message = message;
        result.errors = errors;
      },
      showToast: true,
    });

    return result;
  },

  /* ------------------------------- misc ---------------------------------- */

  resetErrorState: () => set({ error: null, publishErrors: [] }),
}));

function isPublishValidationError(
  value: unknown,
): value is PublishValidationError {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.code === "string" &&
    typeof item.category === "string" &&
    typeof item.message === "string"
  );
}
