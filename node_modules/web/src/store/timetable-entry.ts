import type {
  ITimetableEntryCreateRequired,
  ITimetableEntryResponse,
  ITimetableEntryUpdate,
  SaveEntriesResult,
} from "../interface/timetable-entry.interface.ts";
import type { RequestResponse } from "../interface/common.interface.ts";
import { create } from "zustand";
import { handleRequest } from "../lib/request.ts";
import api from "../lib/axios.ts";
import type { SaveMode } from "../components/timetable/SaveBar.tsx";
import type { DayOfWeek } from "../interface/schedule.interface.ts";

interface StoreState {
  entries: ITimetableEntryResponse[];
  error: string | null;
  isLoading: boolean;
}

export interface SaveEntriesPayload {
  added: ITimetableEntryCreateRequired[];
  timetableId: string;
  removed: Array<{
    dayOfWeek: DayOfWeek;
    periodId: string;
    classArmId: string;
  }>;
}

interface StoreActions {
  fetchEntries: (
    timetableId: string,
  ) => Promise<RequestResponse<ITimetableEntryResponse[]>>;
  fetchClassEntries: (
    timetableId: string,
    classArmId: string,
  ) => Promise<RequestResponse<ITimetableEntryResponse[]>>;
  saveEntries: (
    payload: SaveEntriesPayload,
    mode: SaveMode,
  ) => Promise<RequestResponse<SaveEntriesResult>>;
  updateEntry: (
    id: string,
    entry: ITimetableEntryUpdate,
  ) => Promise<RequestResponse<ITimetableEntryResponse>>;
  deleteEntry: (id: string) => Promise<RequestResponse<void>>;
  resetErrorState: () => void;
}

const initialState: StoreState = {
  entries: [],
  error: null,
  isLoading: false,
};

const ENDPOINT = "/timetables";

const FETCH_ERROR = "Could not load timetable entries. Try again.";
const CREATE_UPDATE_ERROR =
  "Could not create/update timetable entry. Try again.";
const UPDATE_ERROR = "Could not update timetable entry. Try again.";
const DELETE_ERROR = "Could not delete timetable entry. Try again.";

type FieldErrors = Array<{ field: string; message: string }>;

const resolveError = (
  error: {
    response?: {
      data?: {
        message?: string;
        errors?: FieldErrors;
        details?: Record<string, unknown> | null;
      };
    };
  },
  fallback: string,
): {
  message: string;
  errors?: FieldErrors;
  details?: Record<string, unknown> | null;
} => {
  const body = error?.response?.data;
  return {
    message: body?.message ?? fallback,
    errors: body?.errors,
    details: body?.details,
  };
};

export const useTimetableEntryStore = create<StoreState & StoreActions>(
  (set) => ({
    ...initialState,

    /* ---------------------------- fetch entries --------------------------- */

    fetchEntries: async (timetableId) => {
      const result: RequestResponse<ITimetableEntryResponse[]> = {
        success: false,
        message: "",
      };
      set({ entries: [], isLoading: true, error: null });

      await handleRequest<ITimetableEntryResponse[]>({
        request: () => api.get(`${ENDPOINT}/${timetableId}/entries`),
        onSuccess: (response) => {
          const raw = Array.isArray(response.data) ? response.data : [];
          set({ entries: raw, isLoading: false, error: null });
          result.success = true;
          result.message = (response.message as string) ?? "";
          result.data = raw;
        },
        onError: (error) => {
          const { message } = resolveError(error, FETCH_ERROR);
          set({ error: message, isLoading: false });
          result.success = false;
          result.message = message;
        },
        showToast: false,
      });

      return result;
    },

    fetchClassEntries: async (timetableId, classArmId) => {
      const result: RequestResponse<ITimetableEntryResponse[]> = {
        success: false,
        message: "",
      };
      set({ isLoading: true, error: null });

      await handleRequest<ITimetableEntryResponse[]>({
        request: () =>
          api.get(`${ENDPOINT}/${timetableId}/classes/${classArmId}/entries`),
        onSuccess: (response) => {
          const raw = Array.isArray(response.data) ? response.data : [];
          set({ entries: raw, isLoading: false, error: null });
          result.success = true;
          result.message = (response.message as string) ?? "";
          result.data = raw;
        },
        onError: (error) => {
          const { message } = resolveError(error, FETCH_ERROR);
          set({ error: message, isLoading: false });
          result.success = false;
          result.message = message;
        },
        showToast: false,
      });

      return result;
    },

    /* ----------------------- bulk create / update ----------------------- */

    saveEntries: async (entries: SaveEntriesPayload, mode: SaveMode) => {
      const result: RequestResponse<SaveEntriesResult> = {
        success: false,
        message: CREATE_UPDATE_ERROR,
      };
      set({ isLoading: true, error: null });

      await handleRequest<SaveEntriesResult>({
        // Bulk upsert. `mode` scopes validation:
        //   mode=save  → validate (teacher clashes, etc.) then persist
        //   mode=draft → persist without validation
        request: () => api.post(`${ENDPOINT}/bulk?mode=${mode}`, entries),
        onSuccess: (response) => {
          if (!response.data) {
            set({ isLoading: false });
            result.success = false;
            result.message = CREATE_UPDATE_ERROR;
            return;
          }
          const timetableId = entries.timetableId;
          set({ isLoading: false, error: null });
          result.success = true;
          result.message = response.message ?? "Entries saved";
          result.data = response.data;

          if (timetableId) {
            // Fire-and-forget refetch — keeps `entries` authoritative after
            // the upsert (server may have created some, updated others).
            void (async () => {
              await handleRequest<ITimetableEntryResponse[]>({
                request: () => api.get(`${ENDPOINT}/${timetableId}/entries`),
                onSuccess: (r) => {
                  const raw = Array.isArray(r.data) ? r.data : [];
                  set({ entries: raw });
                },
                onError: () => {
                  /* silent — the mutation already succeeded */
                },
                showToast: false,
              });
            })();
          }
        },
        onError: (error) => {
          const { message, errors, details } = resolveError(
            error,
            CREATE_UPDATE_ERROR,
          );
          set({ error: message, isLoading: false });
          result.success = false;
          result.message = message;
          result.errors = errors;
          result.details = details;
        },
        showToast: true,
      });

      return result;
    },

    /* --------------------------- update entry --------------------------- */

    updateEntry: async (id, entry) => {
      const result: RequestResponse<ITimetableEntryResponse> = {
        success: false,
        message: UPDATE_ERROR,
      };
      set({ isLoading: true, error: null });

      await handleRequest<ITimetableEntryResponse>({
        // Entries live under /timetables/:id/entries/:entryId on the backend.
        // `id` here is the *entry* id — caller passes it in. If the update
        // route needs the timetableId too, extend the signature.
        request: () => api.patch(`/timetable-entries/${id}`, entry),
        onSuccess: (response) => {
          if (!response.data) {
            set({ isLoading: false });
            result.success = false;
            result.message = UPDATE_ERROR;
            return;
          }
          const updated = response.data;
          set((state) => ({
            entries: state.entries.map((e) =>
              e.id === updated.id ? updated : e,
            ),
            isLoading: false,
            error: null,
          }));
          result.success = true;
          result.message = response.message ?? "Entry updated";
          result.data = updated;
        },
        onError: (error) => {
          const { message, errors } = resolveError(error, UPDATE_ERROR);
          set({ error: message, isLoading: false });
          result.success = false;
          result.message = message;
          result.errors = errors;
        },
        showToast: true,
      });

      return result;
    },

    /* --------------------------- delete entry --------------------------- */

    deleteEntry: async (id) => {
      const result: RequestResponse<void> = {
        success: false,
        message: DELETE_ERROR,
      };
      set({ isLoading: true, error: null });

      await handleRequest({
        request: () => api.delete(`/timetable-entries/${id}`),
        onSuccess: (response) => {
          set((state) => ({
            entries: state.entries.filter((e) => e.id !== id),
            isLoading: false,
            error: null,
          }));
          result.success = true;
          result.message = response.message ?? "Entry deleted";
        },
        onError: (error) => {
          const { message } = resolveError(error, DELETE_ERROR);
          set({ error: message, isLoading: false });
          result.success = false;
          result.message = message;
        },
        showToast: true,
      });

      return result;
    },

    /* ------------------------------- misc ------------------------------- */

    resetErrorState: () => set({ error: null }),
  }),
);
