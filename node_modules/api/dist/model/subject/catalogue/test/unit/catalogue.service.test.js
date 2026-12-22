import { CatalogueService } from "../../catalogue.service.js";
describe("CatalogueService", () => {
    const catalogue = {
        id: "00000000-0000-4000-8000-000000000001",
        name: "Mathematics",
        code: "MTH",
        stage: "SS",
        suggestedTrack: null,
        description: null,
        isActive: true,
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
        updatedAt: new Date("2026-01-01T00:00:00.000Z"),
    };
    it("delegates internal single and bulk creation to the repository", async () => {
        const repo = {
            create: jest.fn().mockResolvedValue(catalogue),
            createMany: jest.fn().mockResolvedValue([catalogue]),
            getCatalogueById: jest.fn(),
            findByIds: jest.fn(),
            getCatalogues: jest.fn(),
        };
        const service = new CatalogueService(repo);
        const input = { name: "Mathematics", stage: "SS" };
        await expect(service.createCatalogue(input)).resolves.toEqual(catalogue);
        await expect(service.createManyCatalogues([input])).resolves.toEqual([
            catalogue,
        ]);
        expect(repo.create).toHaveBeenCalledWith(input);
        expect(repo.createMany).toHaveBeenCalledWith([input]);
    });
    it("passes catalogue filters through to repository reads", async () => {
        const repo = {
            create: jest.fn(),
            createMany: jest.fn(),
            getCatalogueById: jest.fn().mockResolvedValue(catalogue),
            findByIds: jest.fn(),
            getCatalogues: jest.fn().mockResolvedValue([catalogue]),
        };
        const service = new CatalogueService(repo);
        const filters = { stage: "SS", suggestedTrack: "Science" };
        await expect(service.getCatalogueById(catalogue.id)).resolves.toEqual(catalogue);
        await expect(service.getCatalogues(filters)).resolves.toEqual({
            JSS: [],
            SS: [catalogue],
        });
        expect(repo.getCatalogueById).toHaveBeenCalledWith(catalogue.id);
        expect(repo.getCatalogues).toHaveBeenCalledWith(filters);
    });
});
