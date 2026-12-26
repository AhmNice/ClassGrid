import { create } from "zustand";
import type { RequestResponse } from "../interface/common.interface";
import type {
  IClassLevelSubject,
  IManageClassSubjectAllocations,
} from "../interface/subject.assignment.interface";
import { handleRequest, type ApiError, type errorResponse } from "../lib/request";
import api from "../lib/axios";
import type {
  ClassArmTeachingAssignmentData,
  getTeachingAssignmentParams,
  ITeachingAssignmentCreate,
  ITeachingAssignmentDetails,
  TeachingAssignmentSummary,
  IBulkAssignmentCreate,
  IBulkAssignmentResult,
  IBulkAssignmentUpdate,
  IBulkAssignmentUpdateResult,
  IBulkAssignmentRemovalResult,
} from "../interface/Teaching-assignment.interface";

interface storeState {
  subjectAssignments: IClassLevelSubject[];
  teachingAssignments: ClassArmTeachingAssignmentData | null;
  isLoading: boolean;
  error: string | null;
}

interface storeActions {
  getSubjectAssignments: () => Promise<RequestResponse<IClassLevelSubject[]>>;
  updateSubjectAssignments: (
    assignments: IManageClassSubjectAllocations,
  ) => Promise<RequestResponse<IClassLevelSubject[]>>;
  createTeachingAssignment: (
    data: ITeachingAssignmentCreate,
  ) => Promise<RequestResponse<TeachingAssignmentSummary>>;
  createTeachingAssignmentsBulk: (
    data: IBulkAssignmentCreate,
  ) => Promise<RequestResponse<IBulkAssignmentResult>>;
  updateTeachingAssignmentsBulk: (
    data: IBulkAssignmentUpdate,
  ) => Promise<RequestResponse<IBulkAssignmentUpdateResult>>;
  removeTeachingAssignmentsBulk: (
    assignmentIds: string[],
  ) => Promise<RequestResponse<IBulkAssignmentRemovalResult>>;
  updateAssignment: (
    assignmentId: string,
    data: Partial<ITeachingAssignmentCreate>,
  ) => Promise<RequestResponse<TeachingAssignmentSummary>>;
  getTeachingAssignments(
    params: getTeachingAssignmentParams,
  ): Promise<RequestResponse<ClassArmTeachingAssignmentData>>;
  getTeacherTeachingAssignments: (
    teacherId: string,
    sessionId: string,
  ) => Promise<RequestResponse<ITeachingAssignmentDetails[]>>;
  resetErrorState: () => void;
}

const initialState: storeState = {
  subjectAssignments: [],
  teachingAssignments: null,
  isLoading: false,
  error: null,
};

const SUBJECT_ENDPOINT = "/assignments/subjects";
const TEACHING_ENDPOINT = "/assignments/teaching";

const FETCH_ERROR = "Could not load subject assignments. Try again.";
const UPDATE_ERROR = "Could not save the subject assignments. Try again.";
const FETCH_TEACHING_ERROR = "Could not load teaching assignments. Try again.";
const CREATE_TEACHING_ERROR = "Could not save the assignment. Try again.";
const BULK_TEACHING_ERROR = "Could not save the assignments. Try again.";
const UPDATE_ASSIGNMENT_ERROR = "Could not update the assignment. Try again.";
const BULK_REMOVE_ASSIGNMENT_ERROR =
  "Could not remove the selected assignments. Try again.";

const resolveError = (
  error: ApiError,
  fallback: string,
): { message: string; errors?: errorResponse } => {
  const body = error?.response?.data;
  return { message: body?.message ?? fallback, errors: body?.errors };
};

export const useAssignmentStore = create<storeState & storeActions>((set) => ({
  ...initialState,

  getSubjectAssignments: async () => {
    const result: RequestResponse<IClassLevelSubject[]> = {
      success: false,
      message: "",
    };
    set({ isLoading: true, error: null });

    await handleRequest<IClassLevelSubject[]>({
      request: () => api.get(SUBJECT_ENDPOINT),
      onSuccess: (response) => {
        const raw = Array.isArray(response.data) ? response.data : [];
        set({ subjectAssignments: raw, isLoading: false, error: null });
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

  updateSubjectAssignments: async (assignments) => {
    const result: RequestResponse<IClassLevelSubject[]> = {
      success: false,
      message: UPDATE_ERROR,
    };
    set({ isLoading: true, error: null });

    await handleRequest<IClassLevelSubject[]>({
      request: () => api.put(`${SUBJECT_ENDPOINT}/allocations`, assignments),
      onSuccess: (response) => {
        const raw = Array.isArray(response.data) ? response.data : [];
        set({ subjectAssignments: raw, isLoading: false, error: null });
        result.success = true;
        result.message = response.message ?? "Assignments saved";
        result.data = raw;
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

  createTeachingAssignment: async (data) => {
    const result: RequestResponse<TeachingAssignmentSummary> = {
      success: false,
      message: CREATE_TEACHING_ERROR,
    };
    set({ isLoading: true, error: null });

    await handleRequest<TeachingAssignmentSummary>({
      request: () => api.post(`${TEACHING_ENDPOINT}/`, data),
      onSuccess: (response) => {
        if (!response.data) {
          set({ isLoading: false });
          result.success = false;
          result.message = CREATE_TEACHING_ERROR;
          return;
        }
        set({ isLoading: false, error: null });
        result.success = true;
        result.message = response.message ?? "Teacher assigned";
        result.data = response.data;
      },
      onError: (error) => {
        const { message, errors } = resolveError(error, CREATE_TEACHING_ERROR);
        set({ error: message, isLoading: false });
        result.success = false;
        result.message = message;
        result.errors = errors;
      },
      showToast: true,
    });

    return result;
  },

  createTeachingAssignmentsBulk: async (data) => {
    const result: RequestResponse<IBulkAssignmentResult> = {
      success: false,
      message: BULK_TEACHING_ERROR,
    };

    await handleRequest<IBulkAssignmentResult>({
      request: () => api.post(`${TEACHING_ENDPOINT}/bulk`, data),
      onSuccess: (response) => {
        if (!response.data) return;
        result.success = true;
        result.message = response.message ?? "";
        result.data = response.data;
      },
      onError: (error) => {
        const { message, errors } = resolveError(error, BULK_TEACHING_ERROR);
        result.success = false;
        result.message = message;
        result.errors = errors;
      },
      showToast: false,
    });

    return result;
  },

  updateTeachingAssignmentsBulk: async (data) => {
    const result: RequestResponse<IBulkAssignmentUpdateResult> = {
      success: false,
      message: BULK_TEACHING_ERROR,
    };

    await handleRequest<IBulkAssignmentUpdateResult>({
      request: () => api.patch(`${TEACHING_ENDPOINT}/bulk`, data),
      onSuccess: (response) => {
        if (!response.data) return;
        result.success = true;
        result.message = response.message ?? "";
        result.data = response.data;
      },
      onError: (error) => {
        const { message, errors } = resolveError(error, BULK_TEACHING_ERROR);
        result.success = false;
        result.message = message;
        result.errors = errors;
      },
      showToast: false,
    });

    return result;
  },

  removeTeachingAssignmentsBulk: async (assignmentIds) => {
    const result: RequestResponse<IBulkAssignmentRemovalResult> = {
      success: false,
      message: BULK_REMOVE_ASSIGNMENT_ERROR,
    };
    set({ isLoading: true, error: null });

    await handleRequest<IBulkAssignmentRemovalResult>({
      request: () =>
        api.delete(`${TEACHING_ENDPOINT}/bulk`, {
          data: { assignmentIds },
        }),
      onSuccess: (response) => {
        if (!response.data) {
          set({
            isLoading: false,
            error: BULK_REMOVE_ASSIGNMENT_ERROR,
          });
          result.message = BULK_REMOVE_ASSIGNMENT_ERROR;
          return;
        }
        set({ isLoading: false, error: null });
        result.success = true;
        result.message = response.message ?? "Assignments unassigned";
        result.data = response.data;
      },
      onError: (error) => {
        const { message, errors } = resolveError(
          error,
          BULK_REMOVE_ASSIGNMENT_ERROR,
        );
        set({ error: message, isLoading: false });
        result.success = false;
        result.message = message;
        result.errors = errors;
      },
      showToast: false,
    });

    return result;
  },

  getTeachingAssignments: async (params) => {
    const result: RequestResponse<ClassArmTeachingAssignmentData> = {
      success: false,
      message: "",
    };
    set({ isLoading: true, error: null });

    await handleRequest<ClassArmTeachingAssignmentData>({
      request: () =>
        api.get(
          `${TEACHING_ENDPOINT}/sessions/${params.sessionId}/class-levels/${params.classLevelId}/class-arms/${params.classArmId}`,
        ),
      onSuccess: (response) => {
        if (!response.data) {
          set({ isLoading: false });
          result.success = false;
          result.message = "No teaching assignment data returned.";
          return;
        }
        set({
          teachingAssignments: response.data,
          isLoading: false,
          error: null,
        });
        result.success = true;
        result.message = (response.message as string) ?? "";
        result.data = response.data;
      },
      onError: (error) => {
        const { message } = resolveError(error, FETCH_TEACHING_ERROR);
        set({ error: message, isLoading: false });
        result.success = false;
        result.message = message;
      },
      showToast: false,
    });

    return result;
  },
  getTeacherTeachingAssignments: async (teacherId, sessionId) => {
    const result: RequestResponse<ITeachingAssignmentDetails[]> = {
      success: false,
      message: "Could not load teacher workload.",
    };
    await handleRequest<ITeachingAssignmentDetails[]>({
      request: () =>
        api.get(`${TEACHING_ENDPOINT}/teachers/${teacherId}`, {
          params: { sessionId },
        }),
      onSuccess: (response) => {
        result.success = true;
        result.message = response.message ?? "";
        result.data = Array.isArray(response.data) ? response.data : [];
      },
      onError: (error) => {
        result.message =
          error?.response?.data?.message ?? "Could not load teacher workload.";
      },
      showToast: false,
    });
    return result;
  },
  updateAssignment: async (assignmentId, data) => {
    const result: RequestResponse<TeachingAssignmentSummary> = {
      success: false,
      message: UPDATE_ASSIGNMENT_ERROR,
    };
    set({ isLoading: true, error: null });

    await handleRequest<TeachingAssignmentSummary>({
      request: () => api.patch(`${TEACHING_ENDPOINT}/${assignmentId}`, data),
      onSuccess: (response) => {
        if (!response.data) {
          set({ isLoading: false });
          result.success = false;
          result.message = UPDATE_ASSIGNMENT_ERROR;
          return;
        }
        set({ isLoading: false, error: null });
        result.success = true;
        result.message = response.message ?? "Assignment updated";
        result.data = response.data;
      },
      onError: (error) => {
        const { message, errors } = resolveError(
          error,
          UPDATE_ASSIGNMENT_ERROR,
        );
        set({ error: message, isLoading: false });
        result.success = false;
        result.message = message;
        result.errors = errors;
      },
      showToast: true,
    });

    return result;
  },
  resetErrorState: () => {
    set({ error: null });
  },
}));
