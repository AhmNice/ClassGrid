import type { ClassStage } from "./class.interface";

export interface ISubject {
  id: string;
  schoolId: string;
  name: string;
  code: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  classStage: ClassStage[];
  preferredTimeOfDay: "ANYTIME" | "MORNING" | "AFTERNOON";
  restrictedTimeOfDay: "NONE" | "MORNING" | "AFTERNOON";
  academicTrackId: string | null;
  academicTrack: { id: string; name: string; isActive: boolean } | null;
  defaultPeriodsPerWeek: number | null;
  defaultMaxPeriodsPerDay: number | null;
}

export interface ISubjectCreate {
  name: string;
  code?: string | null;
  isActive?: boolean;
  classStage: ClassStage[];
  preferredTimeOfDay?: "ANYTIME" | "MORNING" | "AFTERNOON";
  restrictedTimeOfDay?: "NONE" | "MORNING" | "AFTERNOON";
  academicTrackId?: string | null;
  defaultPeriodsPerWeek?: number | null;
  defaultMaxPeriodsPerDay?: number | null;
}

export type ISubjectUpdate = Partial<
  Omit<ISubjectCreate, "schoolId"> & { id: string }
>;

export type ISubjectSchedulingRequirements = Pick<
  ISubjectCreate,
  | "defaultPeriodsPerWeek"
  | "defaultMaxPeriodsPerDay"
>;
