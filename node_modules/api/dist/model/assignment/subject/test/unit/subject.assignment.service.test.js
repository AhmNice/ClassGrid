import { SubjectAssignmentService } from "../../subject.assignment.service.js";
jest.mock("@/utils/errorHandler.js", () => ({
    ApiError: class ApiError extends Error {
        statusCode;
        constructor(statusCode, message) {
            super(message);
            this.statusCode = statusCode;
        }
    },
}));
describe("SubjectAssignmentService stage validation", () => {
    let repo;
    let subjectRepo;
    let classLevelRepo;
    let service;
    beforeEach(() => {
        repo = {
            createClassLevelSubject: jest.fn(),
            getAllClassLevelSubjects: jest.fn(),
            getClassLevelSubjectsByClassLevelId: jest.fn(),
            getClassLevelSubjectsBySubjectId: jest.fn(),
            getClassLevelSubjectById: jest.fn(),
            updateClassLevelSubject: jest.fn(),
            deleteClassLevelSubject: jest.fn(),
            removeAllocations: jest.fn(),
            transaction: jest.fn(),
        };
        subjectRepo = {
            getSubjectById: jest.fn(),
            findByIds: jest.fn(),
        };
        classLevelRepo = {
            getClassLevelById: jest.fn(),
            findByIds: jest.fn(),
        };
        service = new SubjectAssignmentService(repo, subjectRepo, classLevelRepo);
    });
    it("rejects direct class-level assignment across stages", async () => {
        subjectRepo.getSubjectById.mockResolvedValue({
            id: "subject-1",
            classStage: ["SS"],
        });
        classLevelRepo.getClassLevelById.mockResolvedValue({
            id: "level-1",
            stage: "JSS",
        });
        await expect(service.assignSubjectToClassLevel({
            schoolId: "school-1",
            classLevelId: "level-1",
            subjectId: "subject-1",
        })).rejects.toMatchObject({ statusCode: 422 });
        expect(subjectRepo.getSubjectById).toHaveBeenCalledWith("subject-1", "school-1");
        expect(classLevelRepo.getClassLevelById).toHaveBeenCalledWith("level-1", "school-1");
        expect(repo.createClassLevelSubject).not.toHaveBeenCalled();
    });
    it("rejects bulk additions across stages but still permits removals", async () => {
        classLevelRepo.findByIds.mockResolvedValue([
            { id: "level-1", stage: "JSS" },
        ]);
        subjectRepo.findByIds.mockResolvedValue([
            { id: "subject-1", classStage: ["SS"] },
        ]);
        await expect(service.updateSubjectAssignments({
            schoolId: "school-1",
            additions: [{ classLevelId: "level-1", subjectId: "subject-1" }],
            removals: [],
        })).rejects.toMatchObject({ statusCode: 422 });
        expect(repo.transaction).not.toHaveBeenCalled();
        repo.transaction.mockImplementation(async (fn) => fn(repo));
        await expect(service.updateSubjectAssignments({
            schoolId: "school-1",
            additions: [],
            removals: [{ classLevelId: "level-1", subjectId: "subject-1" }],
        })).resolves.toBeUndefined();
        expect(repo.removeAllocations).toHaveBeenCalledWith("school-1", [
            { classLevelId: "level-1", subjectId: "subject-1" },
        ]);
    });
    it("rejects related entities that do not belong to the authenticated school", async () => {
        subjectRepo.getSubjectById.mockResolvedValue(null);
        classLevelRepo.getClassLevelById.mockResolvedValue({
            id: "level-1",
            stage: "SS",
        });
        await expect(service.assignSubjectToClassLevel({
            schoolId: "school-1",
            classLevelId: "level-1",
            subjectId: "foreign-subject",
        })).rejects.toMatchObject({ statusCode: 404 });
        expect(subjectRepo.getSubjectById).toHaveBeenCalledWith("foreign-subject", "school-1");
        expect(repo.createClassLevelSubject).not.toHaveBeenCalled();
    });
});
