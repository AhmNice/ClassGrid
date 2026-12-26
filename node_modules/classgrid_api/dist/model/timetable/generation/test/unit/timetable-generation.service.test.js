import { makePeriod, makeTeachingAssignment, } from "../../../../../service/generator/test-utils.js";
import { TimetableGenerationService } from "../../timetable-generation.service.js";
jest.mock("@/utils/errorHandler.js", () => ({
    ApiError: class ApiError extends Error {
        statusCode;
        errors;
        constructor(statusCode, message, errors = []) {
            super(message);
            this.statusCode = statusCode;
            this.errors = errors;
        }
    },
}));
describe("TimetableGenerationService", () => {
    let repo;
    let service;
    const input = {
        days: ["MONDAY"],
        periods: [makePeriod()],
        periodSchedules: [
            {
                id: "schedule-1",
                applicableDays: ["MONDAY"],
                isActive: true,
            },
        ],
        assignments: [makeTeachingAssignment({ periodsPerWeek: 1 })],
        teacherAvailability: [],
        timeOfDaySettings: {
            morningStartTime: "08:00",
            afternoonStartTime: "12:00",
        },
        defaultMaxPeriodsPerDay: 2,
        maxConsecutivePeriods: 3,
        maxTeacherPeriodsPerWeek: 25,
    };
    const status = {
        id: "generation-1",
        status: "PENDING",
        timetableId: null,
        error: null,
        createdAt: new Date("2026-12-19T12:00:00Z"),
        startedAt: null,
        completedAt: null,
        executionTimeMs: null,
    };
    const job = {
        id: status.id,
        sessionId: "session-1",
        schoolId: "school-1",
        requestedTermId: "term-1",
        requestedName: "Generated timetable",
        requestedById: "user-1",
        status: "RUNNING",
        startedAt: new Date("2026-12-19T12:00:00Z"),
        createdAt: status.createdAt,
    };
    beforeEach(() => {
        repo = {
            enqueue: jest.fn(),
            getStatus: jest.fn(),
            listHistory: jest.fn(),
            requeueInterrupted: jest.fn(),
            claimNextPending: jest.fn(),
            getContext: jest.fn(),
            saveGeneratedTimetable: jest.fn(),
            failJob: jest.fn(),
        };
        service = new TimetableGenerationService(repo);
    });
    afterEach(() => {
        jest.restoreAllMocks();
    });
    it("enqueues generation for a term belonging to the caller's school", async () => {
        repo.enqueue.mockResolvedValue(status);
        await expect(service.enqueue({
            termId: "term-1",
            name: "Generated timetable",
            schoolId: "school-1",
            userId: "user-1",
        })).resolves.toEqual(status);
        expect(repo.enqueue).toHaveBeenCalledWith("term-1", "school-1", "Generated timetable", "user-1");
    });
    it("returns not found when the term is outside the caller's school", async () => {
        repo.enqueue.mockResolvedValue(null);
        await expect(service.enqueue({
            termId: "term-1",
            name: "Generated timetable",
            schoolId: "school-1",
            userId: "user-1",
        })).rejects.toMatchObject({ statusCode: 404 });
    });
    it("retrieves a generation status scoped to the caller's school", async () => {
        repo.getStatus.mockResolvedValue(status);
        await expect(service.getStatus("generation-1", "school-1")).resolves.toBe(status);
        expect(repo.getStatus).toHaveBeenCalledWith("generation-1", "school-1");
    });
    it("returns not found for a generation outside the caller's school", async () => {
        repo.getStatus.mockResolvedValue(null);
        await expect(service.getStatus("generation-1", "school-1")).rejects.toMatchObject({ statusCode: 404 });
    });
    it("lists generation history for the caller's school", async () => {
        const history = { items: [], total: 0, page: 1, limit: 20 };
        repo.listHistory.mockResolvedValue(history);
        await expect(service.listHistory("school-1", 1, 20)).resolves.toEqual(history);
        expect(repo.listHistory).toHaveBeenCalledWith("school-1", 1, 20);
    });
    it("processes a claimed job and persists the generated draft", async () => {
        repo.claimNextPending.mockResolvedValue(job);
        repo.getContext.mockResolvedValue({ sessionId: "session-1", input });
        await expect(service.processNext()).resolves.toBe(true);
        expect(repo.getContext).toHaveBeenCalledWith("term-1", "session-1");
        expect(repo.saveGeneratedTimetable).toHaveBeenCalledWith(expect.objectContaining({
            job,
            placements: [
                expect.objectContaining({
                    lesson: expect.objectContaining({
                        assignmentId: "assignment-1",
                    }),
                }),
            ],
        }));
        expect(repo.failJob).not.toHaveBeenCalled();
    });
    it("marks the job failed when no valid timetable can be generated", async () => {
        repo.claimNextPending.mockResolvedValue(job);
        repo.getContext.mockResolvedValue({
            sessionId: "session-1",
            input: {
                ...input,
                teacherAvailability: [
                    {
                        teacherId: "teacher-1",
                        dayOfWeek: "MONDAY",
                        periodId: "period-1",
                        status: "UNAVAILABLE",
                    },
                ],
            },
        });
        await expect(service.processNext()).resolves.toBe(true);
        expect(repo.failJob).toHaveBeenCalledWith("generation-1", "No valid timetable could be generated with the current constraints.", expect.any(Date), expect.any(Number));
        expect(repo.saveGeneratedTimetable).not.toHaveBeenCalled();
    });
    it("records invalid generator input as a failed job", async () => {
        repo.claimNextPending.mockResolvedValue(job);
        repo.getContext.mockResolvedValue({
            sessionId: "session-1",
            input: { ...input, maxConsecutivePeriods: 0 },
        });
        await expect(service.processNext()).resolves.toBe(true);
        expect(repo.failJob).toHaveBeenCalledWith("generation-1", "Invalid maxConsecutivePeriods.", expect.any(Date), expect.any(Number));
    });
    it("marks the job failed when loading its input exceeds the execution limit", async () => {
        repo.claimNextPending.mockResolvedValue(job);
        repo.getContext.mockResolvedValue({ sessionId: "session-1", input });
        jest.spyOn(Date, "now").mockReturnValueOnce(0).mockReturnValue(120_000);
        await expect(service.processNext()).resolves.toBe(true);
        expect(repo.failJob).toHaveBeenCalledWith("generation-1", "Timetable generation exceeded its 2-minute execution limit.", expect.any(Date), 120_000);
        expect(repo.saveGeneratedTimetable).not.toHaveBeenCalled();
    });
    it("returns false when the queue has no pending jobs", async () => {
        repo.claimNextPending.mockResolvedValue(null);
        await expect(service.processNext()).resolves.toBe(false);
        expect(repo.getContext).not.toHaveBeenCalled();
    });
    it("requeues jobs interrupted by a worker restart", async () => {
        repo.requeueInterrupted.mockResolvedValue(2);
        await expect(service.requeueInterrupted()).resolves.toBe(2);
        expect(repo.requeueInterrupted).toHaveBeenCalledTimes(1);
    });
});
