export interface IAcademicTrack {
  id: string;
  schoolId: string;
  name: string;
  description: string | null;
  isActive: boolean;
  isDefault: boolean;
  catalogueKey?: string | null;
  createdAt: Date;
  updatedAt: Date;
  subjectIds: string[];
  classArmIds: string[];
}

export interface IAcademicTrackCreate {
  name: string;
  description?: string | null;
}

export interface IAcademicTrackUpdate {
  name?: string;
  description?: string | null;
  isActive?: boolean;
}

export interface IAcademicTrackRepo {
  createAcademicTrack(
    schoolId: string,
    data: IAcademicTrackCreate,
  ): Promise<IAcademicTrack>;
  getAcademicTracks(
    schoolId: string,
    isActive?: boolean,
  ): Promise<IAcademicTrack[]>;
  getAcademicTrackById(
    schoolId: string,
    id: string,
  ): Promise<IAcademicTrack | null>;
  findAcademicTrackByName(
    schoolId: string,
    name: string,
    excludeId?: string,
  ): Promise<IAcademicTrack | null>;
  updateAcademicTrack(
    schoolId: string,
    id: string,
    data: IAcademicTrackUpdate,
  ): Promise<IAcademicTrack | null>;
  replaceTrackSubjects(
    schoolId: string,
    id: string,
    subjectIds: string[],
  ): Promise<"notFound" | "inactiveTrack" | "invalidSubject" | "updated">;
}
