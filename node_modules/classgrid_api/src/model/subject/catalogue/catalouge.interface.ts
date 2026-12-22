import type { ClassStage } from "@/model/class/level/class.interface.js";

export interface CatalogueListQuery {
  stage?: ClassStage;
  isActive?: boolean;
  suggestedTrack?: string;
}

export interface SubjectCatalogue {
  id: string;
  name: string;
  code: string | null;
  stage: ClassStage;
  suggestedTrack: string | null;
  description: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface SubjectCatalogueCreate {
  name: string;
  code?: string | null;
  stage: ClassStage;
  suggestedTrack?: string | null;
  description?: string | null;
  isActive?: boolean;
}
export interface SubjectCatalogueUpdate {
  name?: string;
  code?: string | null;
  stage?: ClassStage;
  suggestedTrack?: string | null;
  description?: string | null;
  isActive?: boolean;
}

export interface SubjectCatalogueDelete {
  id: string;
}
export interface SubjectCatalogueDeleteMany {
  ids: string[];
}
export interface SubjectCatalogueResponse {
  JSS: SubjectCatalogue[];
  SS: SubjectCatalogue[];
}
