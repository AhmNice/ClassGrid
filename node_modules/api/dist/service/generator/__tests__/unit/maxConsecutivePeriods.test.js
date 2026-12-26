import { hasExceededMaxConsecutivePeriods } from "../../constraints/hard.constraints.js";
const makeLesson = (id, periodSequences, overrides = {}) => {
    const periods = periodSequences.map((sequence) => {
        const startMinutes = 8 * 60 + (sequence - 1) * 60;
        const endMinutes = startMinutes + 60;
        const formatTime = (minutes) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
        return {
            id: `period-${sequence}`,
            name: `Period ${sequence}`,
            sequence,
            startTime: formatTime(startMinutes),
            endTime: formatTime(endMinutes),
        };
    });
    return {
        lesson: {
            id,
            assignmentId: `assignment-${id}`,
            subjectId: `subject-${id}`,
            teacherId: "teacher-1",
            classArmId: `class-${id}`,
            duration: periodSequences.length === 2 ? 2 : 1,
            maxPeriodsPerDay: 8,
            periodsPerWeek: 20,
            preferredTimeOfDay: null,
            restrictedTimeOfDay: "NONE",
            ...overrides,
        },
        day: "MONDAY",
        periods,
    };
};
describe("hasExceededMaxConsecutivePeriods", () => {
    it("returns true when contiguous lessons exceed the teacher's limit", () => {
        const timetable = [
            makeLesson("lesson-1", [1]),
            makeLesson("lesson-2", [2]),
            makeLesson("lesson-3", [3]),
        ];
        expect(hasExceededMaxConsecutivePeriods(timetable, "teacher-1", 2)).toBe(true);
    });
    it("returns false when contiguous lessons exactly meet the limit", () => {
        const timetable = [
            makeLesson("lesson-1", [1]),
            makeLesson("lesson-2", [2]),
            makeLesson("lesson-3", [3]),
        ];
        expect(hasExceededMaxConsecutivePeriods(timetable, "teacher-1", 3)).toBe(false);
    });
    it("counts a double-period lesson as two consecutive periods", () => {
        const timetable = [
            makeLesson("double-lesson", [1, 2]),
            makeLesson("single-lesson", [3]),
        ];
        expect(hasExceededMaxConsecutivePeriods(timetable, "teacher-1", 2)).toBe(true);
    });
    it("resets the streak when period sequences have a gap", () => {
        const timetable = [
            makeLesson("lesson-1", [1]),
            makeLesson("lesson-3", [3]),
            makeLesson("lesson-4", [4]),
        ];
        expect(hasExceededMaxConsecutivePeriods(timetable, "teacher-1", 2)).toBe(false);
    });
    it("resets the streak when the clock times are not contiguous", () => {
        const first = makeLesson("lesson-1", [1]);
        const second = makeLesson("lesson-2", [2]);
        second.periods[0] = {
            ...second.periods[0],
            startTime: "09:15",
            endTime: "10:15",
        };
        expect(hasExceededMaxConsecutivePeriods([first, second], "teacher-1", 1)).toBe(false);
    });
    it("does not carry a consecutive streak across different days", () => {
        const monday = makeLesson("lesson-1", [1, 2]);
        const tuesday = {
            ...makeLesson("lesson-2", [3, 4]),
            day: "TUESDAY",
        };
        expect(hasExceededMaxConsecutivePeriods([monday, tuesday], "teacher-1", 2)).toBe(false);
    });
    it("ignores lessons belonging to other teachers", () => {
        const timetable = [
            makeLesson("lesson-1", [1], { teacherId: "teacher-2" }),
            makeLesson("lesson-2", [2], { teacherId: "teacher-2" }),
            makeLesson("lesson-3", [3], { teacherId: "teacher-2" }),
        ];
        expect(hasExceededMaxConsecutivePeriods(timetable, "teacher-1", 1)).toBe(false);
    });
    it("sorts lessons for evaluation without mutating the timetable", () => {
        const later = makeLesson("lesson-later", [2]);
        const earlier = makeLesson("lesson-earlier", [1]);
        const timetable = [later, earlier];
        expect(hasExceededMaxConsecutivePeriods(timetable, "teacher-1", 1)).toBe(true);
        expect(timetable).toEqual([later, earlier]);
    });
    it("returns false when the teacher has no placed lessons", () => {
        expect(hasExceededMaxConsecutivePeriods([], "teacher-1", 1)).toBe(false);
    });
    it("counts a double-period lesson following a single lesson", () => {
        const timetable = [
            makeLesson("single-lesson", [1]),
            makeLesson("double-lesson", [2, 3]),
        ];
        expect(hasExceededMaxConsecutivePeriods(timetable, "teacher-1", 2)).toBe(true);
    });
});
