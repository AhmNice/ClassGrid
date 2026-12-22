export type TimetableGenerationStatus =
  "PENDING" | "RUNNING" | "SUCCEEDED" | "FAILED" | "CANCELLED";

export interface ITimetableGenerationStatus {
  id: string;
  status: TimetableGenerationStatus;
  timetableId: string | null;
  error: string | null;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
  executionTimeMs: number | null;
}

export interface ITimetableGenerationHistoryItem
  extends ITimetableGenerationStatus {
  requestedName: string | null;
  termName: string | null;
}

export interface ITimetableGenerationHistoryMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
