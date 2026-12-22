export interface IAcademicTrack {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  isDefault: boolean;
  subjectIds: string[];
  classArmIds: string[];
}
