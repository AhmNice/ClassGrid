import { TimetableTeacherConflictError } from "../../teachingAssignment.errors.js";
import { TeachingAssignmentService } from "../../teaching.assignment.service.js";
jest.mock("@/utils/errorHandler.js", () => ({
    ApiError: class ApiError extends Error {
        statusCode;
        constructor(statusCode, message) {
            super(message);
            this.statusCode = statusCode;
        }
    },
}));
describe("TeachingAssignmentService", () => {
    let repo;
    let service;
    const createData = {
        sessionId: "session-1",
        teacherId: "teacher-1",
        subjectId: "subject-1",
        classArmId: "arm-1",
        periodsPerWeek: 5,
    };
    const assignment = (overrides = {}) => ({
        id: "assignment-1",
        sessionId: "session-1",
        teacherId: "teacher-1",
        subjectId: "subject-1",
        classArmId: "arm-1",
        isActive: true,
        periodsPerWeek: 5,
        requiresDoublePeriod: false,
        requiredRoomType: null,
        maxPeriodsPerDay: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        ...overrides,
    });
    beforeEach(() => {
        repo = {
            getBulkCreateContext: jest.fn(),
            getBulkUpdateContext: jest.fn(),
            isValidCreateTarget: jest.fn(),
            findByUniqueKey: jest.fn(),
            findById: jest.fn(),
            list: jest.fn(),
            getByTeacher: jest.fn(),
            getClassArmTeachingAssignmentData: jest.fn(),
            create: jest.fn(),
            reactivate: jest.fn(),
            unassign: jest.fn(),
            update: jest.fn(),
            reassign: jest.fn(),
            getTeachingAssignmentBySession: jest.fn(),
            transaction: jest.fn(),
        };
        service = new TeachingAssignmentService(repo);
    });
    it("unassigns multiple active assignments in one transaction", async () => {
        repo.transaction.mockImplementation((fn) => fn(repo));
        repo.unassign.mockImplementation(async (id) => assignment({ id }));
        await expect(service.bulkUnassignTeachingAssignments({ assignmentIds: ["assignment-1", "assignment-2"] }, "school-1")).resolves.toEqual({
            unassigned: ["assignment-1", "assignment-2"],
            failed: [],
        });
        expect(repo.transaction).toHaveBeenCalledTimes(1);
        expect(repo.unassign).toHaveBeenNthCalledWith(1, "assignment-1", "school-1");
        expect(repo.unassign).toHaveBeenNthCalledWith(2, "assignment-2", "school-1");
    });
    it("reports assignments that are missing or outside the school", async () => {
        repo.transaction.mockImplementation((fn) => fn(repo));
        repo.unassign.mockImplementation(async (id) => id === "missing" ? null : assignment({ id }));
        await expect(service.bulkUnassignTeachingAssignments({ assignmentIds: ["assignment-1", "missing"] }, "school-1")).resolves.toEqual({
            unassigned: ["assignment-1"],
            failed: [
                {
                    id: "missing",
                    message: "Active teaching assignment not found",
                },
            ],
        });
    });
    it("rejects an empty bulk unassign request", async () => {
        await expect(service.bulkUnassignTeachingAssignments({ assignmentIds: [] }, "school-1")).rejects.toMatchObject({ statusCode: 422 });
        expect(repo.transaction).not.toHaveBeenCalled();
    });
    it("creates an assignment for a valid teacher-subject relationship", async () => {
        const created = assignment();
        repo.isValidCreateTarget.mockResolvedValue(true);
        repo.findByUniqueKey.mockResolvedValue(null);
        repo.create.mockResolvedValue(created);
        await expect(service.createTeachingAssignment(createData, "school-1")).resolves.toEqual(created);
        expect(repo.create).toHaveBeenCalledWith(createData);
    });
    it("rejects an invalid teacher-subject relationship", async () => {
        repo.isValidCreateTarget.mockResolvedValue(false);
        await expect(service.createTeachingAssignment(createData, "school-1")).rejects.toMatchObject({ statusCode: 422 });
        expect(repo.create).not.toHaveBeenCalled();
    });
    it("rejects an incompatible direct assignment request", async () => {
        repo.isValidCreateTarget.mockResolvedValue(false);
        await expect(service.createTeachingAssignment(createData, "school-1")).rejects.toMatchObject({ statusCode: 422 });
        expect(repo.create).not.toHaveBeenCalled();
    });
    it("rejects incompatible subjects in bulk assignment requests", async () => {
        repo.getBulkCreateContext.mockResolvedValue({
            sessionValid: true,
            classArmValid: true,
            armSubjectIds: new Set(["subject-1"]),
            compatibleSubjectIds: new Set(),
            activeSubjectIds: new Set(["subject-1"]),
            activeTeacherIds: new Set(["teacher-1"]),
            eligiblePairs: new Set(["teacher-1:subject-1"]),
            existing: new Map(),
        });
        await expect(service.bulkCreateTeachingAssignments({
            sessionId: "session-1",
            classArmId: "arm-1",
            assignments: [
                {
                    subjectId: "subject-1",
                    teacherId: "teacher-1",
                    periodsPerWeek: 5,
                },
            ],
        }, "school-1")).resolves.toMatchObject({
            created: [],
            failed: [
                {
                    subjectId: "subject-1",
                    message: "Subject is not compatible with this class arm's stage or track",
                },
            ],
        });
        expect(repo.transaction).not.toHaveBeenCalled();
    });
    it("does not edit an incompatible historical assignment in a bulk request", async () => {
        const existing = assignment();
        repo.getBulkUpdateContext.mockResolvedValue({
            existing: new Map([[existing.id, existing]]),
            validAssignmentIds: new Set(),
            activeTeacherIds: new Set(["teacher-1"]),
            eligiblePairs: new Set(["teacher-1:subject-1"]),
            taken: new Set(),
        });
        await expect(service.bulkUpdateTeachingAssignments({ updates: [{ id: existing.id, periodsPerWeek: 6 }] }, "school-1")).resolves.toMatchObject({
            updated: [],
            failed: [
                {
                    id: existing.id,
                    message: "Assignment is no longer valid for this school and class arm",
                },
            ],
        });
        expect(repo.transaction).not.toHaveBeenCalled();
    });
    it("rejects duplicate active assignments", async () => {
        repo.isValidCreateTarget.mockResolvedValue(true);
        repo.findByUniqueKey.mockResolvedValue(assignment());
        await expect(service.createTeachingAssignment(createData, "school-1")).rejects.toMatchObject({ statusCode: 422 });
    });
    it("reassigns a class subject to another eligible teacher", async () => {
        const existing = assignment();
        const updated = assignment({ teacherId: "teacher-2" });
        repo.findById.mockResolvedValue(existing);
        repo.isValidCreateTarget.mockResolvedValue(true);
        repo.findByUniqueKey.mockResolvedValue(null);
        repo.reassign.mockResolvedValue(updated);
        await expect(service.updateTeachingAssignment(existing.id, "school-1", {
            teacherId: "teacher-2",
        })).resolves.toEqual(updated);
        expect(repo.reassign).toHaveBeenCalledWith(existing.id, "school-1", {
            teacherId: "teacher-2",
        });
    });
    it("rejects reassignment to a duplicate active teacher assignment", async () => {
        const existing = assignment();
        repo.findById.mockResolvedValue(existing);
        repo.isValidCreateTarget.mockResolvedValue(true);
        repo.findByUniqueKey.mockResolvedValue(assignment({ id: "other-assignment", teacherId: "teacher-2" }));
        await expect(service.updateTeachingAssignment(existing.id, "school-1", {
            teacherId: "teacher-2",
        })).rejects.toMatchObject({ statusCode: 422 });
        expect(repo.reassign).not.toHaveBeenCalled();
    });
    it("reports timetable slot conflicts during teacher reassignment", async () => {
        const existing = assignment();
        repo.findById.mockResolvedValue(existing);
        repo.isValidCreateTarget.mockResolvedValue(true);
        repo.findByUniqueKey.mockResolvedValue(null);
        repo.reassign.mockRejectedValue(new TimetableTeacherConflictError());
        await expect(service.updateTeachingAssignment(existing.id, "school-1", {
            teacherId: "teacher-2",
        })).rejects.toMatchObject({
            statusCode: 409,
            message: "The new teacher already has a timetable entry in one of this assignment's slots.",
        });
    });
    it("stores the weekly period requirement", async () => {
        const existing = assignment();
        const updated = assignment({ periodsPerWeek: 8 });
        repo.findById.mockResolvedValue(existing);
        repo.isValidCreateTarget.mockResolvedValue(true);
        repo.findByUniqueKey.mockResolvedValue(null);
        repo.reassign.mockResolvedValue(updated);
        await service.updateTeachingAssignment(existing.id, "school-1", {
            periodsPerWeek: 8,
        });
        expect(repo.reassign).toHaveBeenCalledWith(existing.id, "school-1", {
            periodsPerWeek: 8,
        });
    });
});
