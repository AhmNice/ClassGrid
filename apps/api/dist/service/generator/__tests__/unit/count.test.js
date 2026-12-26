import { countGaps } from "../../helper/count.js";
const makePeriod = (id, sequence) => ({
    id,
    name: id,
    sequence,
    startTime: `${String(7 + sequence).padStart(2, "0")}:00`,
    endTime: `${String(8 + sequence).padStart(2, "0")}:00`,
});
const makeSlot = (day, id, sequence) => ({
    day,
    period: makePeriod(id, sequence),
});
const makePlacedLesson = (id, classArmId, day, periodSequences) => ({
    lesson: {
        id,
        assignmentId: `assignment-${id}`,
        subjectId: `subject-${id}`,
        teacherId: `teacher-${id}`,
        classArmId,
        duration: periodSequences.length === 2 ? 2 : 1,
        maxPeriodsPerDay: 4,
        periodsPerWeek: 5,
        preferredTimeOfDay: null,
        restrictedTimeOfDay: "NONE",
    },
    day,
    periods: periodSequences.map((sequence) => makePeriod(`period-${sequence}`, sequence)),
});
describe("countGaps", () => {
    it("returns zero when lessons are in consecutive periods", () => {
        const lessons = [
            makePlacedLesson("1", "class-1", "MONDAY", [1]),
            makePlacedLesson("2", "class-1", "MONDAY", [2]),
            makePlacedLesson("3", "class-1", "MONDAY", [3]),
        ];
        const availableSlots = [
            makeSlot("MONDAY", "period-1", 1),
            makeSlot("MONDAY", "period-2", 2),
            makeSlot("MONDAY", "period-3", 3),
        ];
        expect(countGaps(lessons, availableSlots)).toBe(0);
    });
    it("counts unoccupied teaching slots between lessons", () => {
        const lessons = [
            makePlacedLesson("1", "class-1", "MONDAY", [1]),
            makePlacedLesson("2", "class-1", "MONDAY", [3]),
        ];
        const availableSlots = [
            makeSlot("MONDAY", "period-1", 1),
            makeSlot("MONDAY", "period-2", 2),
            makeSlot("MONDAY", "period-3", 3),
        ];
        expect(countGaps(lessons, availableSlots)).toBe(1);
    });
    it("does not count slots outside the first and last occupied periods", () => {
        const lessons = [
            makePlacedLesson("1", "class-1", "MONDAY", [2]),
            makePlacedLesson("2", "class-1", "MONDAY", [3]),
        ];
        const availableSlots = [
            makeSlot("MONDAY", "period-1", 1),
            makeSlot("MONDAY", "period-2", 2),
            makeSlot("MONDAY", "period-3", 3),
            makeSlot("MONDAY", "period-4", 4),
        ];
        expect(countGaps(lessons, availableSlots)).toBe(0);
    });
    it("evaluates different class arms independently", () => {
        const lessons = [
            makePlacedLesson("1", "class-1", "MONDAY", [1]),
            makePlacedLesson("2", "class-1", "MONDAY", [3]),
            makePlacedLesson("3", "class-2", "MONDAY", [2]),
        ];
        const availableSlots = [
            makeSlot("MONDAY", "period-1", 1),
            makeSlot("MONDAY", "period-2", 2),
            makeSlot("MONDAY", "period-3", 3),
        ];
        expect(countGaps(lessons, availableSlots)).toBe(1);
    });
    it("evaluates different days independently", () => {
        const lessons = [
            makePlacedLesson("1", "class-1", "MONDAY", [1]),
            makePlacedLesson("2", "class-1", "MONDAY", [3]),
            makePlacedLesson("3", "class-1", "TUESDAY", [2]),
        ];
        const availableSlots = [
            makeSlot("MONDAY", "period-1", 1),
            makeSlot("MONDAY", "period-2", 2),
            makeSlot("MONDAY", "period-3", 3),
            makeSlot("TUESDAY", "period-1", 1),
            makeSlot("TUESDAY", "period-2", 2),
            makeSlot("TUESDAY", "period-3", 3),
        ];
        expect(countGaps(lessons, availableSlots)).toBe(1);
    });
    it("ignores slots belonging to other days", () => {
        const lessons = [
            makePlacedLesson("1", "class-1", "MONDAY", [1]),
            makePlacedLesson("2", "class-1", "MONDAY", [3]),
        ];
        const availableSlots = [
            makeSlot("MONDAY", "period-1", 1),
            makeSlot("TUESDAY", "period-2", 2),
            makeSlot("MONDAY", "period-3", 3),
        ];
        expect(countGaps(lessons, availableSlots)).toBe(0);
    });
    it("does not count an occupied period as a gap", () => {
        const lessons = [
            makePlacedLesson("1", "class-1", "MONDAY", [1]),
            makePlacedLesson("2", "class-1", "MONDAY", [2]),
            makePlacedLesson("3", "class-1", "MONDAY", [3]),
        ];
        const availableSlots = [
            makeSlot("MONDAY", "period-1", 1),
            makeSlot("MONDAY", "period-2", 2),
            makeSlot("MONDAY", "period-3", 3),
        ];
        expect(countGaps(lessons, availableSlots)).toBe(0);
    });
    it("does not mutate the lessons array", () => {
        const lessons = [
            makePlacedLesson("1", "class-1", "MONDAY", [3]),
            makePlacedLesson("2", "class-1", "MONDAY", [1]),
        ];
        const originalOrder = [...lessons];
        const availableSlots = [
            makeSlot("MONDAY", "period-1", 1),
            makeSlot("MONDAY", "period-2", 2),
            makeSlot("MONDAY", "period-3", 3),
        ];
        countGaps(lessons, availableSlots);
        expect(lessons).toEqual(originalOrder);
    });
    it("returns zero for an empty timetable", () => {
        expect(countGaps([], [])).toBe(0);
    });
    it("returns zero when there are no available slots between lessons", () => {
        const lessons = [
            makePlacedLesson("1", "class-1", "MONDAY", [1]),
            makePlacedLesson("2", "class-1", "MONDAY", [3]),
        ];
        const availableSlots = [
            makeSlot("MONDAY", "period-1", 1),
            makeSlot("MONDAY", "period-3", 3),
        ];
        expect(countGaps(lessons, availableSlots)).toBe(0);
    });
});
