jest.mock("@/generated/prisma/client.js", () => ({
    Prisma: {
        PrismaClientKnownRequestError: class PrismaClientKnownRequestError extends Error {
        },
    },
}));
import { SubjectService } from "../../subject.service.js";
describe("SubjectService", () => {
    let repo;
    let trackRepo;
    let catalogueRepo;
    let service;
    const activeTrack = {
        id: "track-1",
        schoolId: "School-1",
        name: "Science",
        description: null,
        isActive: true,
        isDefault: true,
        catalogueKey: "science",
        createdAt: new Date("2026-01-01"),
        updatedAt: new Date("2026-01-01"),
        subjectIds: [],
        classArmIds: [],
    };
    const makeSubject = (o = {}) => ({
        id: "subj-1",
        schoolId: "School-1",
        name: "SUBJECT-1",
        code: "SUB-1",
        isActive: true,
        createdAt: new Date("2026-01-01"),
        updatedAt: new Date("2026-01-01"),
        defaultAllowConsecutive: true,
        defaultMaxConsecutive: 1,
        defaultMaxPeriodsPerDay: 3,
        defaultPeriodsPerWeek: 5,
        classStage: ["SS"],
        academicTrackId: null,
        academicTrack: null,
        ...o,
    });
    const createSubject = {
        schoolId: "School-1",
        name: "Mathematics",
        code: "Maths",
        classStage: ["SS"],
        academicTrackId: null,
        isActive: true,
        defaultAllowConsecutive: true,
        defaultMaxConsecutive: 1,
        defaultMaxPeriodsPerDay: 2,
        defaultPeriodsPerWeek: 5,
    };
    beforeEach(() => {
        repo = {
            createSubject: jest.fn(),
            createMany: jest.fn(),
            importMany: jest.fn(),
            getSubjects: jest.fn(),
            getSubjectById: jest.fn(),
            updateSubject: jest.fn(),
            deleteSubject: jest.fn(),
            findDuplicate: jest.fn(),
            findByIds: jest.fn(),
        };
        catalogueRepo = {
            create: jest.fn(),
            createMany: jest.fn(),
            getCatalogueById: jest.fn(),
            findByIds: jest.fn(),
            getCatalogues: jest.fn(),
        };
        trackRepo = {
            createAcademicTrack: jest.fn(),
            getAcademicTracks: jest.fn(),
            getAcademicTrackById: jest.fn(),
            findAcademicTrackByName: jest.fn(),
            updateAcademicTrack: jest.fn(),
            replaceTrackSubjects: jest.fn(),
        };
        service = new SubjectService(repo, trackRepo, catalogueRepo);
    });
    describe("createSubject", () => {
        it("allows a JSS subject without a track", async () => {
            const created = makeSubject({ classStage: ["JSS"] });
            repo.findDuplicate.mockResolvedValue(null);
            repo.createSubject.mockResolvedValue(created);
            await expect(service.createSubject({ ...createSubject, classStage: ["JSS"] })).resolves.toEqual(created);
            expect(trackRepo.getAcademicTrackById).not.toHaveBeenCalled();
        });
        it("rejects a JSS subject with a track", async () => {
            repo.findDuplicate.mockResolvedValue(null);
            await expect(service.createSubject({
                ...createSubject,
                classStage: ["JSS"],
                academicTrackId: activeTrack.id,
            })).rejects.toMatchObject({ statusCode: 422 });
            expect(repo.createSubject).not.toHaveBeenCalled();
        });
        it("allows an SS subject without a track as a general subject", async () => {
            const created = makeSubject();
            repo.findDuplicate.mockResolvedValue(null);
            repo.createSubject.mockResolvedValue(created);
            await expect(service.createSubject(createSubject)).resolves.toEqual(created);
        });
        it("allows an SS subject with an active track from the same school", async () => {
            const created = makeSubject({
                academicTrackId: activeTrack.id,
                academicTrack: {
                    id: activeTrack.id,
                    name: activeTrack.name,
                    isActive: true,
                },
            });
            repo.findDuplicate.mockResolvedValue(null);
            repo.createSubject.mockResolvedValue(created);
            trackRepo.getAcademicTrackById.mockResolvedValue(activeTrack);
            await expect(service.createSubject({
                ...createSubject,
                academicTrackId: activeTrack.id,
            })).resolves.toEqual(created);
            expect(trackRepo.getAcademicTrackById).toHaveBeenCalledWith("School-1", activeTrack.id);
        });
        it("rejects a track belonging to another school", async () => {
            repo.findDuplicate.mockResolvedValue(null);
            trackRepo.getAcademicTrackById.mockResolvedValue(null);
            await expect(service.createSubject({
                ...createSubject,
                academicTrackId: activeTrack.id,
            })).rejects.toThrow("Academic track must belong to this school");
        });
        it("rejects an inactive track", async () => {
            repo.findDuplicate.mockResolvedValue(null);
            trackRepo.getAcademicTrackById.mockResolvedValue({
                ...activeTrack,
                isActive: false,
            });
            await expect(service.createSubject({
                ...createSubject,
                academicTrackId: activeTrack.id,
            })).rejects.toThrow("Inactive academic tracks cannot be assigned");
        });
        it("rejects duplicate subjects", async () => {
            repo.findDuplicate.mockResolvedValue(makeSubject({ name: "Mathematics" }));
            await expect(service.createSubject(createSubject)).rejects.toThrow("Subject name or code already exists");
        });
    });
    describe("importMany", () => {
        const catalogueItem = (stage, suggestedTrack = null) => ({
            id: `catalogue-${stage}-${suggestedTrack ?? "general"}`,
            name: "Biology",
            code: "BIO",
            stage,
            suggestedTrack,
            description: null,
            isActive: true,
            createdAt: new Date("2026-01-01"),
            updatedAt: new Date("2026-01-01"),
        });
        it("imports JSS and general SS subjects without a track", async () => {
            const jss = catalogueItem("JSS");
            const general = catalogueItem("SS");
            catalogueRepo.findByIds.mockResolvedValue([jss, general]);
            repo.importMany.mockResolvedValue({ imported: [], alreadyPresent: [] });
            trackRepo.getAcademicTracks.mockResolvedValue([]);
            await service.importMany([jss.id, general.id], "School-1");
            expect(repo.importMany).toHaveBeenCalledWith(expect.arrayContaining([
                expect.objectContaining({
                    classStage: ["JSS"],
                    academicTrackId: null,
                }),
                expect.objectContaining({
                    classStage: ["SS"],
                    academicTrackId: null,
                }),
            ]));
        });
        it("resolves a suggested track by stable key and rejects a missing track", async () => {
            const science = catalogueItem("SS", "Science");
            catalogueRepo.findByIds.mockResolvedValue([science]);
            trackRepo.getAcademicTracks.mockResolvedValue([activeTrack]);
            repo.importMany.mockResolvedValue({ imported: [], alreadyPresent: [] });
            await service.importMany([science.id], "School-1");
            expect(repo.importMany).toHaveBeenCalledWith([
                expect.objectContaining({ academicTrackId: activeTrack.id }),
            ]);
            trackRepo.getAcademicTracks.mockResolvedValue([]);
            await expect(service.importMany([science.id], "School-1")).rejects.toThrow("active Science academic track is required");
        });
        it("rejects missing or inactive catalogue records before writes", async () => {
            catalogueRepo.findByIds.mockResolvedValue([]);
            await expect(service.importMany(["missing"], "School-1")).rejects.toThrow("missing or inactive");
            expect(repo.importMany).not.toHaveBeenCalled();
        });
    });
    describe("updateSubject", () => {
        it("allows assigning a valid track while updating an SS subject", async () => {
            const existing = makeSubject();
            const assigned = makeSubject({
                academicTrackId: activeTrack.id,
                academicTrack: {
                    id: activeTrack.id,
                    name: activeTrack.name,
                    isActive: true,
                },
            });
            repo.getSubjectById.mockResolvedValue(existing);
            repo.getSubjects.mockResolvedValue({
                items: [existing],
                total: 1,
                page: 1,
                limit: 100,
            });
            repo.updateSubject.mockResolvedValue(assigned);
            trackRepo.getAcademicTrackById.mockResolvedValue(activeTrack);
            await expect(service.updateSubject("subj-1", "School-1", {
                academicTrackId: activeTrack.id,
            })).resolves.toEqual(assigned);
            expect(repo.updateSubject).toHaveBeenCalledWith("subj-1", "School-1", {
                academicTrackId: activeTrack.id,
                name: existing.name,
                code: existing.code,
            });
        });
        it("preserves an existing track on unrelated updates", async () => {
            const existing = makeSubject({
                academicTrackId: activeTrack.id,
                academicTrack: {
                    id: activeTrack.id,
                    name: activeTrack.name,
                    isActive: false,
                },
            });
            repo.getSubjectById.mockResolvedValue(existing);
            repo.getSubjects.mockResolvedValue({
                items: [existing],
                total: 1,
                page: 1,
                limit: 100,
            });
            repo.updateSubject.mockResolvedValue(existing);
            await service.updateSubject("subj-1", "School-1", { name: "Updated" });
            expect(repo.updateSubject).toHaveBeenCalledWith("subj-1", "School-1", {
                name: "Updated",
                code: existing.code,
            });
            expect(trackRepo.getAcademicTrackById).not.toHaveBeenCalled();
        });
        it("rejects explicitly reselecting an inactive existing track", async () => {
            const existing = makeSubject({ academicTrackId: activeTrack.id });
            repo.getSubjectById.mockResolvedValue(existing);
            trackRepo.getAcademicTrackById.mockResolvedValue({
                ...activeTrack,
                isActive: false,
            });
            await expect(service.updateSubject("subj-1", "School-1", {
                academicTrackId: activeTrack.id,
            })).rejects.toThrow("Inactive academic tracks cannot be assigned");
        });
        it("rejects assigning a track when updating a JSS subject", async () => {
            repo.getSubjectById.mockResolvedValue(makeSubject({ classStage: ["JSS"] }));
            await expect(service.updateSubject("subj-1", "School-1", {
                academicTrackId: activeTrack.id,
            })).rejects.toMatchObject({ statusCode: 422 });
        });
        it("rejects changing an SS subject to JSS while retaining its track", async () => {
            repo.getSubjectById.mockResolvedValue(makeSubject({ academicTrackId: activeTrack.id }));
            await expect(service.updateSubject("subj-1", "School-1", { classStage: ["JSS"] })).rejects.toMatchObject({ statusCode: 422 });
        });
        it("returns null when the subject does not exist", async () => {
            repo.getSubjectById.mockResolvedValue(null);
            await expect(service.updateSubject("missing", "School-1", { name: "Updated" })).resolves.toBeNull();
        });
    });
});
