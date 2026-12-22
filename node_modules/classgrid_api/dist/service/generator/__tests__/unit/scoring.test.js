import { createPlacedLesson } from "@/service/generator/helper/generator.helper.js";
import { calculateDistributionGain, calculateDistributionScore, countTeachingDays, } from "@/service/generator/optimization/scoring.js";
const makePlacedLesson = (id, assignmentId, day) => {
    const lesson = {
        id,
        assignmentId,
        subjectId: `subject-${id}`,
        teacherId: `teacher-${id}`,
        classArmId: `class-${id}`,
        duration: 1,
        maxPeriodsPerDay: 2,
        periodsPerWeek: 5,
    };
    const domain = {
        lesson,
        slots: [],
    };
    const slot = {
        day,
        period: {
            id: `period-${id}`,
            name: `Period ${id}`,
            sequence: 1,
            startTime: "08:00",
            endTime: "09:00",
        },
    };
    return createPlacedLesson(domain, slot);
};
describe("countTeachingDays", () => {
    it("counts distinct teaching days for an assignment", () => {
        const timetable = [
            makePlacedLesson("lesson-1", "assignment-1", "MONDAY"),
            makePlacedLesson("lesson-2", "assignment-1", "MONDAY"),
            makePlacedLesson("lesson-3", "assignment-1", "TUESDAY"),
            makePlacedLesson("lesson-4", "assignment-1", "WEDNESDAY"),
        ];
        expect(countTeachingDays(timetable, "assignment-1")).toBe(3);
    });
    it("ignores lessons belonging to other assignments", () => {
        const timetable = [
            makePlacedLesson("lesson-1", "assignment-1", "MONDAY"),
            makePlacedLesson("lesson-2", "assignment-2", "TUESDAY"),
            makePlacedLesson("lesson-3", "assignment-2", "WEDNESDAY"),
        ];
        expect(countTeachingDays(timetable, "assignment-1")).toBe(1);
    });
    it("returns zero when an assignment has no placed lessons", () => {
        const timetable = [makePlacedLesson("lesson-1", "assignment-2", "MONDAY")];
        expect(countTeachingDays(timetable, "assignment-1")).toBe(0);
    });
    it("returns zero for an empty timetable", () => {
        expect(countTeachingDays([], "assignment-1")).toBe(0);
    });
});
describe("calculateDistributionScore", () => {
    it("returns the number of distinct teaching days for an assignment", () => {
        const timetable = [
            makePlacedLesson("lesson-1", "assignment-1", "MONDAY"),
            makePlacedLesson("lesson-2", "assignment-1", "MONDAY"),
            makePlacedLesson("lesson-3", "assignment-1", "TUESDAY"),
        ];
        expect(calculateDistributionScore(timetable, "assignment-1")).toBe(2);
    });
});
describe("calculateDistributionGain", () => {
    it("returns one when a candidate introduces a new teaching day", () => {
        const timetable = [
            makePlacedLesson("lesson-1", "assignment-1", "MONDAY"),
            makePlacedLesson("lesson-2", "assignment-1", "TUESDAY"),
        ];
        const candidate = makePlacedLesson("lesson-3", "assignment-1", "WEDNESDAY");
        expect(calculateDistributionGain(timetable, candidate)).toBe(1);
    });
    it("returns zero when the assignment already has a lesson on that day", () => {
        const timetable = [
            makePlacedLesson("lesson-1", "assignment-1", "MONDAY"),
            makePlacedLesson("lesson-2", "assignment-1", "TUESDAY"),
        ];
        const candidate = makePlacedLesson("lesson-3", "assignment-1", "MONDAY");
        expect(calculateDistributionGain(timetable, candidate)).toBe(0);
    });
    it("does not count another assignment's teaching days", () => {
        const timetable = [makePlacedLesson("lesson-1", "assignment-2", "MONDAY")];
        const candidate = makePlacedLesson("lesson-2", "assignment-1", "MONDAY");
        expect(calculateDistributionGain(timetable, candidate)).toBe(1);
    });
    it("returns one when the timetable is empty", () => {
        const candidate = makePlacedLesson("lesson-1", "assignment-1", "MONDAY");
        expect(calculateDistributionGain([], candidate)).toBe(1);
    });
});
