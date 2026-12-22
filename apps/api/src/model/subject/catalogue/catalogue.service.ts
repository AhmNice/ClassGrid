import {
  type CatalogueListQuery,
  type SubjectCatalogue,
  type SubjectCatalogueCreate,
  SubjectCatalogueResponse,
} from "@/model/subject/catalogue/catalouge.interface.js";
import type { ISubjectCatalogueRepo } from "@/model/subject/catalogue/catalogue.repo.js";

export interface ICatalogueService {
  createCatalogue(
    subjectCatalogue: SubjectCatalogueCreate,
  ): Promise<SubjectCatalogue>;
  createManyCatalogues(
    subjectCatalogues: SubjectCatalogueCreate[],
  ): Promise<SubjectCatalogue[]>;
  getCatalogueById(id: string): Promise<SubjectCatalogue | null>;
  getCatalogues(query?: CatalogueListQuery): Promise<SubjectCatalogueResponse>;
}
export class CatalogueService implements ICatalogueService {
  constructor(private readonly catalogueRepo: ISubjectCatalogueRepo) {}

  async createCatalogue(
    subjectCatalogue: SubjectCatalogueCreate,
  ): Promise<SubjectCatalogue> {
    return await this.catalogueRepo.create(subjectCatalogue);
  }

  async createManyCatalogues(
    subjectCatalogues: SubjectCatalogueCreate[],
  ): Promise<SubjectCatalogue[]> {
    return await this.catalogueRepo.createMany(subjectCatalogues);
  }

  async getCatalogueById(id: string): Promise<SubjectCatalogue | null> {
    return await this.catalogueRepo.getCatalogueById(id);
  }

  async getCatalogues(
    query?: CatalogueListQuery,
  ): Promise<SubjectCatalogueResponse> {
    const catalogues = await this.catalogueRepo.getCatalogues(query);
    return {
      JSS: catalogues.filter((c) => c.stage === "JSS"),
      SS: catalogues.filter((c) => c.stage === "SS"),
    };
  }
}
