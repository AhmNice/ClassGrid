import type { IListQuery } from "@/types/pagination.js";
import { ClassStage } from "../class/level/class.interface.js";
import type { PreferredTimeOfDay } from "@/generated/prisma/client.js";
export type RestrictedTimeOfDay = "NONE" | "MORNING" | "AFTERNOON";
export interface ISubject {
  id: string;
  schoolId: string;
  name: string;
  code: string | null;
  isActive: boolean;
  classStage: ClassStage[];
  preferredTimeOfDay: PreferredTimeOfDay;
  restrictedTimeOfDay: RestrictedTimeOfDay;
  createdAt: Date;
  updatedAt: Date;
  defaultPeriodsPerWeek: number | null;
  defaultMaxPeriodsPerDay: number | null;
  academicTrackId: string | null;
  academicTrack: { id: string; name: string; isActive: boolean } | null;
}

export interface ISubjectCreate {
  schoolId: string;
  name: string;
  classStage: ClassStage[];
  preferredTimeOfDay?: PreferredTimeOfDay;
  restrictedTimeOfDay?: RestrictedTimeOfDay;
  code?: string | null;
  isActive?: boolean;
  defaultPeriodsPerWeek?: number | null;
  defaultMaxPeriodsPerDay?: number | null;
  academicTrackId?: string | null;
}

export type ISubjectUpdate = Partial<Omit<ISubjectCreate, "schoolId">>;

export type ISubjectSchedulingRequirements = Pick<
  ISubjectCreate,
  "defaultPeriodsPerWeek" | "defaultMaxPeriodsPerDay"
>;

export interface ISubjectListQuery extends IListQuery {
  schoolId: string;
  isActive?: boolean;
}

export interface ISubjectCsvImportRow {
  rowNumber: number;
  name: string;
  code?: string | null;
  stage: ClassStage;
  academicTrackId?: string | null;
}
