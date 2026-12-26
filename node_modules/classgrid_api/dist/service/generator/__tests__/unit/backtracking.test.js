import { GeneratorTimeoutError } from "../../generator-error.js";
import * as heuristics from "../../solver/mrv.heuristic.js";
import * as forwardChecking from "../../solver/forward-checking.js";
import { backtrack } from "../../solver/backtracking.js";
const makeLesson = (id, overrides = {}) => ({
    id,
    assignmentId: `assignment-${id}`,
    subjectId: `subject-${id}`,
    teacherId: "teacher-1",
    classArmId: `class-${id}`,
    duration: 1,
    maxPeriodsPerDay: 4,
    periodsPerWeek: 2,
    preferredTimeOfDay: null,
    restrictedTimeOfDay: "NONE",
    ...overrides,
});
const makeSlot = (id, sequence, startTime, endTime) => ({
    day: "MONDAY",
    period: { id, name: id, sequence, startTime, endTime },
});
const period1 = makeSlot("period-1", 1, "08:00", "09:00");
const period2 = makeSlot("period-2", 2, "09:00", "10:00");
const period3 = makeSlot("period-3", 3, "10:00", "11:00");
const makeDomain = (lesson, slots) => ({
    lesson: { ...lesson, duration: 1 },
    slots,
});
const runBacktrack = (domains, timetable) => backtrack({
    domains,
    timetable,
    availableSlots: [period1, period2, period3],
    maxConsecutivePeriods: 1,
    maxTeacherPeriodsPerWeek: 10,
    teacherAvailability: [],
});
describe("backtrack", () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });
    it("places every lesson when the domains have a valid assignment", () => {
        const first = makeLesson("first", { teacherId: "teacher-1" });
        const second = makeLesson("second", { teacherId: "teacher-2" });
        const timetable = [];
        const forwardCheck = jest.spyOn(forwardChecking, "forwardCheck");
        const solved = runBacktrack([makeDomain(first, [period1]), makeDomain(second, [period1])], timetable);
        expect(solved).toBe(true);
        expect(timetable).toHaveLength(2);
        expect(new Set(timetable.map((lesson) => lesson.lesson.id))).toEqual(new Set(["first", "second"]));
        expect(forwardCheck).not.toHaveBeenCalled();
    });
    it("backs up from a dead-end choice and finds a valid alternative", () => {
        const first = makeLesson("first", { classArmId: "class-1" });
        const second = makeLesson("second", { classArmId: "class-2" });
        const domains = [
            makeDomain(first, [period1, period3]),
            makeDomain(second, [period1, period2]),
        ];
        const timetable = [];
        const solved = runBacktrack(domains, timetable);
        expect(solved).toBe(true);
        expect(timetable).toHaveLength(2);
        expect(timetable.map((lesson) => lesson.periods[0]?.id).sort()).toEqual([
            "period-1",
            "period-3",
        ]);
    });
    it("returns false when a domain has no slots and leaves the timetable unchanged", () => {
        const lesson = makeLesson("unplaceable");
        const initial = {
            lesson: makeLesson("already-placed", {
                assignmentId: "assignment-existing",
                classArmId: "class-existing",
                teacherId: "teacher-existing",
            }),
            day: "TUESDAY",
            periods: [period2.period],
        };
        const timetable = [initial];
        const solved = runBacktrack([makeDomain(lesson, [])], timetable);
        expect(solved).toBe(false);
        expect(timetable).toEqual([initial]);
    });
    it("returns true for an empty domain list", () => {
        expect(runBacktrack([], [])).toBe(true);
    });
    it("stops searching when its execution deadline has passed", () => {
        expect(() => backtrack({
            domains: [],
            timetable: [],
            availableSlots: [],
            maxConsecutivePeriods: 1,
            maxTeacherPeriodsPerWeek: 10,
            teacherAvailability: [],
            deadline: 0,
        })).toThrow(GeneratorTimeoutError);
    });
    it("restores the timetable after a recursive branch fails", () => {
        const root = makeLesson("root", { teacherId: "teacher-root" });
        const firstPeer = makeLesson("first-peer");
        const secondPeer = makeLesson("second-peer");
        const domains = [
            makeDomain(root, [period1, period2]),
            makeDomain(firstPeer, [period1, period2, period3]),
            makeDomain(secondPeer, [period1, period2, period3]),
        ];
        jest.spyOn(heuristics, "orderValues").mockImplementationOnce(() => [
            {
                slot: period1,
                remainingDomains: [
                    makeDomain(firstPeer, [period3]),
                    makeDomain(secondPeer, [period3]),
                ],
            },
            {
                slot: period2,
                remainingDomains: [
                    makeDomain(firstPeer, [period1, period3]),
                    makeDomain(secondPeer, [period3]),
                ],
            },
        ]);
        const timetable = [];
        const solved = runBacktrack(domains, timetable);
        expect(solved).toBe(true);
        expect(timetable).toHaveLength(3);
        expect(timetable.map((lesson) => ({
            lessonId: lesson.lesson.id,
            periodId: lesson.periods[0]?.id,
        }))).toEqual([
            { lessonId: "root", periodId: "period-2" },
            { lessonId: "second-peer", periodId: "period-3" },
            { lessonId: "first-peer", periodId: "period-1" },
        ]);
    });
    it("checks the deadline while evaluating candidates", () => {
        const lesson = makeLesson("deadline");
        jest
            .spyOn(Date, "now")
            .mockReturnValueOnce(0)
            .mockReturnValueOnce(0)
            .mockReturnValue(2);
        expect(() => backtrack({
            domains: [makeDomain(lesson, [period1])],
            timetable: [],
            availableSlots: [period1],
            maxConsecutivePeriods: 1,
            maxTeacherPeriodsPerWeek: 10,
            teacherAvailability: [],
            deadline: 1,
        })).toThrow(GeneratorTimeoutError);
    });
});
