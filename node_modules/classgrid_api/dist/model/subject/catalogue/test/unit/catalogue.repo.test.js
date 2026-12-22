import { SubjectCatalogueRepo } from "../../catalogue.repo.js";
jest.mock("@/lib/prisma.js", () => ({ prisma: {} }));
describe("SubjectCatalogueRepo", () => {
    const record = {
        id: "00000000-0000-4000-8000-000000000001",
        name: "Biology",
        code: "BIO",
        stage: "SS",
        suggestedTrack: "Science",
        description: "Study of living organisms",
        isActive: true,
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
        updatedAt: new Date("2026-01-01T00:00:00.000Z"),
    };
    const makeRepository = () => {
        const db = {
            subjectCatalogue: {
                create: jest.fn().mockResolvedValue(record),
                createManyAndReturn: jest.fn().mockResolvedValue([record]),
                findFirst: jest.fn().mockResolvedValue(record),
                findMany: jest.fn().mockResolvedValue([record]),
            },
        };
        return {
            db,
            repo: new SubjectCatalogueRepo(db),
        };
    };
    it("creates one catalogue item with safe defaults", async () => {
        const { db, repo } = makeRepository();
        const input = { name: "Biology", stage: "SS" };
        await expect(repo.create(input)).resolves.toEqual(record);
        expect(db.subjectCatalogue.create).toHaveBeenCalledWith({
            data: {
                name: "Biology",
                code: null,
                stage: "SS",
                suggestedTrack: null,
                description: null,
                isActive: true,
            },
        });
    });
    it("creates multiple catalogue items and skips empty bulk writes", async () => {
        const { db, repo } = makeRepository();
        await expect(repo.createMany([])).resolves.toEqual([]);
        expect(db.subjectCatalogue.createManyAndReturn).not.toHaveBeenCalled();
        await expect(repo.createMany([
            {
                name: "Biology",
                stage: "SS",
                suggestedTrack: "Science",
            },
        ])).resolves.toEqual([record]);
        expect(db.subjectCatalogue.createManyAndReturn).toHaveBeenCalledWith({
            data: [
                {
                    name: "Biology",
                    code: null,
                    stage: "SS",
                    suggestedTrack: "Science",
                    description: null,
                    isActive: true,
                },
            ],
            skipDuplicates: true,
        });
    });
    it("lists active items by default, applying stage and track-compatible filters", async () => {
        const { db, repo } = makeRepository();
        const query = {
            stage: "SS",
            suggestedTrack: "Science",
        };
        await expect(repo.getCatalogues(query)).resolves.toEqual([record]);
        expect(db.subjectCatalogue.findMany).toHaveBeenCalledWith({
            where: {
                isActive: true,
                stage: "SS",
                OR: [
                    { suggestedTrack: null },
                    { suggestedTrack: { equals: "General", mode: "insensitive" } },
                    { suggestedTrack: { equals: "Science", mode: "insensitive" } },
                ],
            },
            orderBy: [{ name: "asc" }, { id: "asc" }],
        });
    });
    it("allows explicit inactive filtering and hides inactive detail records", async () => {
        const { db, repo } = makeRepository();
        await repo.getCatalogues({ isActive: false });
        expect(db.subjectCatalogue.findMany).toHaveBeenCalledWith({
            where: { isActive: false },
            orderBy: [{ name: "asc" }, { id: "asc" }],
        });
        await repo.getCatalogueById(record.id);
        expect(db.subjectCatalogue.findFirst).toHaveBeenCalledWith({
            where: { id: record.id, isActive: true },
        });
    });
});
