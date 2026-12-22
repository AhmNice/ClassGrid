import { prisma } from "@/lib/prisma.js";
import type { PrismaTx } from "@/types/general.js";
import {
  type CatalogueListQuery,
  type SubjectCatalogue,
  type SubjectCatalogueCreate,
} from "@/model/subject/catalogue/catalouge.interface.js";

export interface ISubjectCatalogueRepo {
  create(subjectCatalogue: SubjectCatalogueCreate): Promise<SubjectCatalogue>;
  createMany(
    subjectCatalogues: SubjectCatalogueCreate[],
  ): Promise<SubjectCatalogue[]>;
  getCatalogueById(id: string): Promise<SubjectCatalogue | null>;
  findByIds(ids: string[]): Promise<SubjectCatalogue[]>;
  getCatalogues(query?: CatalogueListQuery): Promise<SubjectCatalogue[]>;
}

export class SubjectCatalogueRepo implements ISubjectCatalogueRepo {
  constructor(private readonly db: PrismaTx = prisma) {}

  async create(
    subjectCatalogue: SubjectCatalogueCreate,
  ): Promise<SubjectCatalogue> {
    return await this.db.subjectCatalogue.create({
      data: {
        name: subjectCatalogue.name,
        code: subjectCatalogue.code ?? null,
        stage: subjectCatalogue.stage,
        suggestedTrack: subjectCatalogue.suggestedTrack ?? null,
        description: subjectCatalogue.description ?? null,
        isActive: subjectCatalogue.isActive ?? true,
      },
    });
  }
  async findByIds(ids: string[]): Promise<SubjectCatalogue[]> {
    if (ids.length === 0) return [];
    return await this.db.subjectCatalogue.findMany({
      where: {
        id: { in: ids },
        isActive: true,
      },
    });
  }
  async createMany(
    subjectCatalogues: SubjectCatalogueCreate[],
  ): Promise<SubjectCatalogue[]> {
    if (subjectCatalogues.length === 0) return [];

    return await this.db.subjectCatalogue.createManyAndReturn({
      data: subjectCatalogues.map((catalogue) => ({
        name: catalogue.name,
        code: catalogue.code ?? null,
        stage: catalogue.stage,
        suggestedTrack: catalogue.suggestedTrack ?? null,
        description: catalogue.description ?? null,
        isActive: catalogue.isActive ?? true,
      })),
      skipDuplicates: true,
    });
  }

  async getCatalogueById(id: string): Promise<SubjectCatalogue | null> {
    return await this.db.subjectCatalogue.findFirst({
      where: {
        id,
        isActive: true,
      },
    });
  }

  async getCatalogues(
    query: CatalogueListQuery = {},
  ): Promise<SubjectCatalogue[]> {
    return await this.db.subjectCatalogue.findMany({
      where: {
        isActive: query.isActive ?? true,
        ...(query.stage ? { stage: query.stage } : {}),
        ...(query.suggestedTrack
          ? {
              OR: [
                { suggestedTrack: null },
                {
                  suggestedTrack: {
                    equals: "General",
                    mode: "insensitive",
                  },
                },
                {
                  suggestedTrack: {
                    equals: query.suggestedTrack,
                    mode: "insensitive",
                  },
                },
              ],
            }
          : {}),
      },
      orderBy: [{ name: "asc" }, { id: "asc" }],
    });
  }
}
