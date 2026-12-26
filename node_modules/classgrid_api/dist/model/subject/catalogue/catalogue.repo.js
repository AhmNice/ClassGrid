import { prisma } from "../../../lib/prisma.js";
export class SubjectCatalogueRepo {
    db;
    constructor(db = prisma) {
        this.db = db;
    }
    async create(subjectCatalogue) {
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
    async findByIds(ids) {
        if (ids.length === 0)
            return [];
        return await this.db.subjectCatalogue.findMany({
            where: {
                id: { in: ids },
                isActive: true,
            },
        });
    }
    async createMany(subjectCatalogues) {
        if (subjectCatalogues.length === 0)
            return [];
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
    async getCatalogueById(id) {
        return await this.db.subjectCatalogue.findFirst({
            where: {
                id,
                isActive: true,
            },
        });
    }
    async getCatalogues(query = {}) {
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
