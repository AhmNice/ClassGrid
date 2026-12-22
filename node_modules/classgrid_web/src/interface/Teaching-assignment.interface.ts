// teachingAssignment.interface.ts

import type { RoomType } from "./room.interface";

export interface TeacherSummary {
  id: string;
  title: string | null;
  firstName: string;
  lastName: string;
  staffCode: string;
  isActive: boolean;
}

export interface ITeachingAssignment {
  id: string;
  sessionId: string;
  teacherId: string;
  subjectId: string;
  classArmId: string;
  isActive: boolean;
  periodsPerWeek: number;
  requiresDoublePeriod: boolean;
  requiredRoomType: RoomType | null;
  maxPeriodsPerDay: number | null;
  createdAt: Date;
  updatedAt: Date;
}
export interface ITeachingAssignmentDetails extends ITeachingAssignment {
  teacher: {
    id: string;
    title: string | null;
    firstName: string;
    lastName: string;
    staffCode: string | null;
  };
  subject: {
    id: string;
    name: string;
    code: string | null;
  };
  classArm: {
    id: string;
    name: string;
    classLevel: { id: string; name: string };
  };
}

/** A subject as it appears inside a class-arm teaching-assignment response. */
export interface SubjectWithTeachers {
  id: string;
  name: string;
  code: string | null;
  defaultPeriodsPerWeek: number | null;
  /** False only for historical assignments that must be removed, not edited. */
  isCompatible?: boolean;
  compatibilityIssue?: string | null;
  /** Teachers the server considers eligible to teach this subject. */
  eligibleTeachers: TeacherSummary[];
  /** Assignments currently in place for this subject (0 or 1 in practice). */
  assignments: TeachingAssignmentSummary[];
  /** Server-computed: true iff at least one assignment exists. */
  isAssigned: boolean;
}

export interface TeachingAssignmentSummary {
  id: string;
  subjectId: string;
  teacherId: string;
  periodsPerWeek: number;
  requiresDoublePeriod: boolean;
  maxPeriodsPerDay: number | null;
  teacher: TeacherSummary;
}

/** One class arm's full teaching-assignment payload. */
export interface ClassArmTeachingAssignmentData {
  classArm: {
    id: string;
    name: string;
    classLevel: { id: string; name: string };
  };
  subjects: SubjectWithTeachers[];
}

export interface getTeachingAssignmentParams {
  sessionId: string;
  classArmId: string;
  classLevelId: string;
}

export interface ITeachingAssignmentCreate {
  sessionId: string;
  teacherId: string;
  subjectId: string;
  classArmId: string;

  isActive?: boolean;
  periodsPerWeek: number;
  requiresDoublePeriod?: boolean;
  requiredRoomType?: RoomType;
  maxPeriodsPerDay?: number | null;
}

export interface IBulkAssignmentRow {
  subjectId: string;
  teacherId: string;
  periodsPerWeek: number;
  requiresDoublePeriod?: boolean;
  maxPeriodsPerDay?: number | null;
}

export interface IBulkAssignmentCreate {
  sessionId: string;
  classArmId: string;
  assignments: IBulkAssignmentRow[];
}

export interface IBulkAssignmentResult {
  created: Array<{ id: string; subjectId: string }>;
  failed: Array<{ subjectId: string; message: string }>;
}

export interface IBulkAssignmentUpdateRow {
  id: string;
  teacherId?: string;
  periodsPerWeek?: number;
  requiresDoublePeriod?: boolean;
  maxPeriodsPerDay?: number | null;
}

export interface IBulkAssignmentUpdate {
  updates: IBulkAssignmentUpdateRow[];
}

export interface IBulkAssignmentUpdateResult {
  updated: Array<{ id: string }>;
  failed: Array<{ id: string; message: string }>;
}

export interface IBulkAssignmentRemovalResult {
  unassigned: string[];
  failed: Array<{ id: string; message: string }>;
}
