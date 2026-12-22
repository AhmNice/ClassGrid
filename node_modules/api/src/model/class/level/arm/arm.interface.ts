export interface IClassArm {
  id: string;
  schoolId: string;
  classLevelId: string;
  academicTrackId: string | null;
  name: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
export interface ISummaryClassArmItem {
  id: string;
  name: string;
  classLevelId: string;
  className: string;
  classStage: string;
  academicTrackId: string | null;
  isActive: boolean;
  track: string | null;
  // subjects?:Subject[];
  room?: string;
  createdAt: Date;
  updatedAt: Date;
}
export interface IClassLevelSummary {
  id: string;
  stage: string;
  name: string;
  track?: string;
}
export interface IClassArmItem extends IClassArm {
  classLevel: IClassLevelSummary;
  academicTrack: { name: string } | null;
}
export interface IClassArmCreate {
  classLevelId: string;
  name: string;
  isActive?: boolean;
  academicTrackId?: string | null;
}
export interface IClassArmUpdate {
  name?: string;
  isActive?: boolean;
  academicTrackId?: string | null;
}

export interface IClassArmListQuery {
  schoolId: string;
  query?: string;
  isActive?: boolean;
  page: number;
  limit: number;
  sortBy: "name" | "createdAt";
  sortOrder: "asc" | "desc";
}
