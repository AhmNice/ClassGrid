import { RoomType } from "@/model/room/room.interface.js";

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

export interface ITeachingAssignmentBulkRow {
  subjectId: string;
  teacherId: string;
  periodsPerWeek: number;
  requiresDoublePeriod?: boolean;
  maxPeriodsPerDay?: number | null;
}

export interface ITeachingAssignmentBulkCreate {
  sessionId: string;
  classArmId: string;
  assignments: ITeachingAssignmentBulkRow[];
}

export interface ITeachingAssignmentBulkResult {
  created: ITeachingAssignment[];
  failed: Array<{ subjectId: string; message: string }>;
}

export interface IBulkCreateContext {
  sessionValid: boolean;
  classArmValid: boolean;
  armSubjectIds: Set<string>;
  compatibleSubjectIds: Set<string>;
  activeSubjectIds: Set<string>;
  activeTeacherIds: Set<string>;
  eligiblePairs: Set<string>;
  existing: Map<string, { id: string; isActive: boolean }>;
}

export interface ITeachingAssignmentBulkUpdateRow {
  id: string;
  teacherId?: string;
  periodsPerWeek?: number;
  requiresDoublePeriod?: boolean;
  maxPeriodsPerDay?: number | null;
}

export interface ITeachingAssignmentBulkUpdate {
  updates: ITeachingAssignmentBulkUpdateRow[];
}

export interface ITeachingAssignmentBulkUpdateResult {
  updated: ITeachingAssignment[];
  failed: Array<{ id: string; message: string }>;
}

export interface ITeachingAssignmentBulkUnassign {
  assignmentIds: string[];
}

export interface ITeachingAssignmentBulkUnassignResult {
  unassigned: string[];
  failed: Array<{ id: string; message: string }>;
}

export interface IBulkUpdateContext {
  existing: Map<string, ITeachingAssignment>;
  validAssignmentIds: Set<string>;
  activeTeacherIds: Set<string>;
  eligiblePairs: Set<string>;
  taken: Set<string>;
}

export type ITeachingAssignmentUpdate = Partial<
  Pick<
    ITeachingAssignment,
    | "teacherId"
    | "periodsPerWeek"
    | "requiresDoublePeriod"
    | "requiredRoomType"
    | "maxPeriodsPerDay"
    | "isActive"
  >
>;

export interface ITeachingAssignmentListQuery {
  sessionId?: string;
  teacherId?: string;
  subjectId?: string;
  classArmId?: string;
  isActive?: boolean;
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
