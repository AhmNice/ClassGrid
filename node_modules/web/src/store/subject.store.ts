import { create } from "zustand";
import type { RequestResponse } from "../interface/common.interface";
import type {
  ISubject,
  ISubjectCreate,
  ISubjectUpdate,
} from "../interface/subject.interface";
import { handleRequest } from "../lib/request";
import api from "../lib/axios";

interface storeState {
  subjects: ISubject[];
  loading: boolean;
  error: string | null;
}
interface storeActions {
  createSubject: (
    subject: ISubjectCreate,
  ) => Promise<RequestResponse<ISubject>>;
  updateSubject: (
    subject: ISubjectUpdate,
  ) => Promise<RequestResponse<ISubject>>;
  getSubjects: () => Promise<RequestResponse<ISubject[]>>;
  deleteSubject: (subjectId: string) => Promise<RequestResponse<null>>;
}

const initialState: storeState = {
  subjects: [],
  loading: false,
  error: null,
};
const ENDPOINT = "/subjects";

const FETCH_ERROR = "Could not load subjects. Try again.";
const CREATE_ERROR = "Could not add the subject. Try again.";

/** A subject as the API sends it: JSON has no Date type. */
type RawSubject = Omit<ISubject, "createdAt" | "updatedAt"> & {
  createdAt: string;
  updatedAt: string;
};

const toSubject = (raw: RawSubject): ISubject => ({
  ...raw,
  createdAt: new Date(raw.createdAt ?? Date.now()),
  updatedAt: new Date(raw.updatedAt ?? raw.createdAt ?? Date.now()),
});

type FieldErrors = Array<{ field: string; message: string }>;

const resolveError = (
  error: unknown,
  fallback: string,
): { message: string; errors?: FieldErrors } => {
  const body = (error as { response?: { data?: { message?: string; errors?: FieldErrors } } } | null)?.response?.data;
  return {
    message: body?.message ?? fallback,
    errors: body?.errors,
  };
};

export const useSubjectStore = create<storeState & storeActions>((set) => ({
  ...initialState,

  createSubject: async (subject) => {
    const result: RequestResponse<ISubject> = {
      success: false,
      message: CREATE_ERROR,
    };

    await handleRequest<RawSubject>({
      request: () => api.post(ENDPOINT, subject),
      onSuccess: (response) => {
        if (!response.data) {
          result.message = CREATE_ERROR;
          return;
        }

        const created = toSubject(response.data);
        set((state) => ({
          subjects: [...state.subjects, created],
          error: null,
        }));
        result.success = true;
        result.message = response.message ?? "Subject added";
        result.data = created;
      },
      onError: (error) => {
        const { message, errors } = resolveError(error, CREATE_ERROR);
        set({ error: message });
        result.success = false;
        result.message = message;
        result.errors = errors;
      },
      showToast: true,
    });

    return result;
  },
  updateSubject: async (subject) => {
    const result: RequestResponse<ISubject> = {
      success: false,
      message: "Could not update the subject. Try again.",
    };

    await handleRequest<RawSubject>({
      request: () => api.patch(`${ENDPOINT}/${subject.id}`, subject),
      onSuccess: (response) => {
        if (!response.data) {
          result.message = "Could not update the subject. Try again.";
          return;
        }

        const updated = toSubject(response.data);
        set((state) => ({
          subjects: state.subjects.map((s) => (s.id === updated.id ? updated : s)),
          error: null,
        }));
        result.success = true;
        result.message = response.message ?? "Subject updated";
        result.data = updated;
      },
      onError: (error) => {
        const { message, errors } = resolveError(error, "Could not update the subject. Try again.");
        set({ error: message });
        result.success = false;
        result.message = message;
        result.errors = errors;
      },
      showToast: true,
    });

    return result;
  },
  deleteSubject: async (subjectId) => {
    const result: RequestResponse<null> = {
      success: false,
      message: "Could not delete the subject. Try again.",
    };

    await handleRequest<null>({
      request: () => api.delete(`${ENDPOINT}/${subjectId}`),
      onSuccess: (response) => {
        set((state) => ({
          subjects: state.subjects.filter((subject) => subject.id !== subjectId),
          error: null,
        }));
        result.success = true;
        result.message = response.message ?? "Subject deleted";
      },
      onError: (error) => {
        const { message } = resolveError(error, "Could not delete the subject. Try again.");
        result.success = false;
        result.message = message;
        set({ error: message });
      },
      showToast: false,
    });

    return result;
  },
  getSubjects: async () => {
    const result: RequestResponse<ISubject[]> = {
      success: false,
      message: "",
    };
    set({ loading: true, error: null });

    const rawSubjects: RawSubject[] = [];
    let totalPages = 1;

    for (let page = 1; page <= totalPages; page += 1) {
      let pageSubjects: RawSubject[] = [];
      const requestResult = await handleRequest<RawSubject[]>({
        request: () => api.get(ENDPOINT, { params: { page, limit: 100 } }),
        onSuccess: (response) => {
          pageSubjects = Array.isArray(response.data) ? response.data : [];
          const reportedTotalPages = Number(response.details?.totalPages);
          totalPages =
            Number.isInteger(reportedTotalPages) && reportedTotalPages > 0
              ? reportedTotalPages
              : page;
          result.message = response.message ?? "";
        },
        onError: (error) => {
          const { message } = resolveError(error, FETCH_ERROR);
          set({ error: message, loading: false });
          result.success = false;
          result.message = message;
        },
        showToast: false,
      });

      if (!requestResult.success) return result;
      rawSubjects.push(...pageSubjects);
    }

    const subjects = rawSubjects.map(toSubject);
    set({ subjects, loading: false, error: null });
    result.success = true;
    result.data = subjects;

    return result;
  },
}));
