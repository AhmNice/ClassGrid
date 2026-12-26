import { hasClassArmConflict, hasConflict, hasExceededDailyLimit, hasExceededTeacherWeeklyLimit, hasReachedWeeklyLimit, hasTeacherConflict, hardConstraints, } from "../../constraints/hard.constraints.js";
const makePlacedLesson = ({ id, teacherId = "teacher-1", classArmId = "class-1", assignmentId = `assignment-${id}`, day = "MONDAY", startTime = "08:00", endTime = "09:00", sequence = 1, periods = 1, }) => {
    const lesson = {
        id,
        assignmentId,
        subjectId: `subject-${id}`,
        teacherId,
        classArmId,
        duration: periods === 2 ? 2 : 1,
        maxPeriodsPerDay: 8,
        periodsPerWeek: 20,
        preferredTimeOfDay: null,
        restrictedTimeOfDay: "NONE",
    };
    const placedPeriods = Array.from({ length: periods }, (_, index) => ({
        id: `period-${sequence + index}`,
        name: `Period ${sequence + index}`,
        sequence: sequence + index,
        startTime: index === 0
            ? startTime
            : `${String(Number(startTime.slice(0, 2)) + index).padStart(2, "0")}:00`,
        endTime: index === periods - 1
            ? endTime
            : `${String(Number(startTime.slice(0, 2)) + index + 1).padStart(2, "0")}:00`,
    }));
    return { lesson, day, periods: placedPeriods };
};
describe("hard constraint conflicts", () => {
    const first = makePlacedLesson({ id: "first" });
    it("detects overlapping lessons for the same class arm", () => {
        const second = makePlacedLesson({
            id: "second",
            teacherId: "teacher-2",
        });
        expect(hasClassArmConflict(first, second)).toBe(true);
    });
    it("does not report a class-arm conflict when class arms differ", () => {
        const second = makePlacedLesson({
            id: "second",
            classArmId: "class-2",
        });
        expect(hasClassArmConflict(first, second)).toBe(false);
    });
    it("detects overlapping lessons for the same teacher across class arms", () => {
        const second = makePlacedLesson({
            id: "second",
            classArmId: "class-2",
        });
        expect(hasTeacherConflict(first, second)).toBe(true);
    });
    it("does not report a teacher conflict when teachers differ", () => {
        const second = makePlacedLesson({
            id: "second",
            teacherId: "teacher-2",
        });
        expect(hasTeacherConflict(first, second)).toBe(false);
    });
    it("does not treat back-to-back periods as overlapping", () => {
        const second = makePlacedLesson({
            id: "second",
            startTime: "09:00",
            endTime: "10:00",
            sequence: 2,
        });
        expect(hasConflict(first, second)).toBe(false);
    });
    it("does not report a conflict across different days", () => {
        const second = makePlacedLesson({
            id: "second",
            day: "TUESDAY",
        });
        expect(hasConflict(first, second)).toBe(false);
    });
    it("reports a conflict when either the teacher or class arm is shared", () => {
        const sameClass = makePlacedLesson({
            id: "same-class",
            teacherId: "teacher-2",
        });
        const sameTeacher = makePlacedLesson({
            id: "same-teacher",
            classArmId: "class-2",
        });
        expect(hasConflict(first, sameClass)).toBe(true);
        expect(hasConflict(first, sameTeacher)).toBe(true);
    });
});
describe("assignment period limits", () => {
    it("detects when adding a lesson exceeds the assignment's daily limit", () => {
        const existing = makePlacedLesson({
            id: "existing",
            periods: 2,
        });
        const candidate = makePlacedLesson({
            id: "candidate",
            assignmentId: existing.lesson.assignmentId,
        });
        expect(hasExceededDailyLimit([existing], candidate, 2)).toBe(true);
    });
    it("allows the assignment's daily limit to be met exactly", () => {
        const existing = makePlacedLesson({
            id: "existing",
            periods: 2,
        });
        const candidate = makePlacedLesson({
            id: "candidate",
            assignmentId: existing.lesson.assignmentId,
        });
        expect(hasExceededDailyLimit([existing], candidate, 3)).toBe(false);
    });
    it("does not count another day or another assignment against the daily limit", () => {
        const existing = makePlacedLesson({ id: "existing" });
        const otherDay = makePlacedLesson({
            id: "other-day",
            assignmentId: existing.lesson.assignmentId,
            day: "TUESDAY",
        });
        const otherAssignment = makePlacedLesson({
            id: "other-assignment",
            day: "TUESDAY",
        });
        const candidate = makePlacedLesson({
            id: "candidate",
            assignmentId: existing.lesson.assignmentId,
        });
        expect(hasExceededDailyLimit([existing, otherDay, otherAssignment], candidate, 2)).toBe(false);
    });
    it("detects when adding a lesson exceeds the assignment's weekly limit", () => {
        const existing = makePlacedLesson({
            id: "existing",
            periods: 2,
        });
        const candidate = makePlacedLesson({
            id: "candidate",
            assignmentId: existing.lesson.assignmentId,
            day: "TUESDAY",
        });
        expect(hasReachedWeeklyLimit([existing], candidate, 2)).toBe(true);
    });
    it("allows the assignment's weekly limit to be met exactly", () => {
        const existing = makePlacedLesson({ id: "existing" });
        const candidate = makePlacedLesson({
            id: "candidate",
            assignmentId: existing.lesson.assignmentId,
            day: "TUESDAY",
        });
        expect(hasReachedWeeklyLimit([existing], candidate, 2)).toBe(false);
    });
    it("detects teacher weekly overload across all of their assignments", () => {
        const timetable = [
            makePlacedLesson({ id: "lesson-1", periods: 2 }),
            makePlacedLesson({
                id: "lesson-2",
                assignmentId: "assignment-2",
                classArmId: "class-2",
                periods: 2,
                day: "TUESDAY",
            }),
        ];
        expect(hasExceededTeacherWeeklyLimit(timetable, "teacher-1", 3)).toBe(true);
    });
    it("ignores other teachers when checking the teacher weekly limit", () => {
        const timetable = [
            makePlacedLesson({ id: "lesson-1", teacherId: "teacher-2", periods: 3 }),
        ];
        expect(hasExceededTeacherWeeklyLimit(timetable, "teacher-1", 1)).toBe(false);
    });
});
describe("hardConstraints registry", () => {
    it("exposes the hard constraint functions and class-arm capacity validator", () => {
        expect(hardConstraints).toEqual(expect.objectContaining({
            hasClassArmConflict,
            hasTeacherConflict,
            hasConflict,
            hasExceededDailyLimit,
            hasReachedWeeklyLimit,
            hasExceededMaxConsecutivePeriods: expect.any(Function),
            hasExceededTeacherWeeklyLimit,
            hasTeacherUnavailablePeriod: expect.any(Function),
            validateClassArmCapacity: expect.any(Function),
        }));
    });
});
