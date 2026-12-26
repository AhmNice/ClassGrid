import { forwardCheck } from "../../solver/forward-checking.js";
import { makeSlot } from "../../test-utils.js";
const makeLesson = (overrides = {}) => ({
    id: "lesson-1",
    assignmentId: "assignment-1",
    subjectId: "subject-1",
    teacherId: "teacher-1",
    classArmId: "class-1",
    duration: 1,
    maxPeriodsPerDay: 4,
    periodsPerWeek: 10,
    preferredTimeOfDay: null,
    restrictedTimeOfDay: "NONE",
    ...overrides,
});
const makePeriod = (id, sequence, startTime, endTime) => ({ id, name: id, sequence, startTime, endTime });
const makePlacedLesson = (lesson, period, day = "MONDAY") => ({ lesson, day, periods: [period] });
const makeDomain = (lesson, slots) => ({
    lesson: { ...lesson, duration: 1 },
    slots,
});
describe("Forward Checking Algorithm", () => {
    const firstPeriod = makePeriod("period-1", 1, "08:00", "08:45");
    const secondPeriod = makePeriod("period-2", 2, "08:45", "09:30");
    const thirdPeriod = makePeriod("period-3", 3, "09:30", "10:15");
    const placed = makePlacedLesson(makeLesson({ id: "placed-lesson", assignmentId: "placed-assignment" }), firstPeriod);
    it("filters conflicting slots from each domain and retains valid alternatives", () => {
        const conflictingLesson = makeLesson({
            id: "candidate-lesson",
            assignmentId: "candidate-assignment",
        });
        const domains = [
            makeDomain(conflictingLesson, [
                makeSlot({ period: firstPeriod }),
                makeSlot({ period: secondPeriod }),
            ]),
        ];
        const result = forwardCheck({
            domains,
            placedLesson: placed,
            timetable: [],
            maxConsecutivePeriods: 3,
            maxTeacherPeriodsPerWeek: 25,
        });
        expect(result).not.toBeNull();
        expect(result?.[0]?.slots).toEqual([makeSlot({ period: secondPeriod })]);
        expect(domains[0]?.slots).toEqual([
            makeSlot({ period: firstPeriod }),
            makeSlot({ period: secondPeriod }),
        ]);
    });
    it("returns null when filtering leaves any lesson with no available slots", () => {
        const conflictingLesson = makeLesson({
            id: "candidate-lesson",
            assignmentId: "candidate-assignment",
        });
        const result = forwardCheck({
            domains: [
                makeDomain(conflictingLesson, [makeSlot({ period: firstPeriod })]),
            ],
            placedLesson: placed,
            timetable: [],
            maxConsecutivePeriods: 3,
            maxTeacherPeriodsPerWeek: 25,
        });
        expect(result).toBeNull();
    });
    it("returns an empty domain list when there are no unplaced lessons", () => {
        const result = forwardCheck({
            domains: [],
            placedLesson: placed,
            timetable: [],
            maxConsecutivePeriods: 3,
            maxTeacherPeriodsPerWeek: 25,
        });
        expect(result).toEqual([]);
    });
    it("includes the placed lesson when enforcing the teacher weekly limit", () => {
        const sameTeacherLesson = makeLesson({
            id: "candidate-lesson",
            assignmentId: "candidate-assignment",
            teacherId: placed.lesson.teacherId,
        });
        const result = forwardCheck({
            domains: [
                makeDomain(sameTeacherLesson, [makeSlot({ period: thirdPeriod })]),
            ],
            placedLesson: placed,
            timetable: [],
            maxConsecutivePeriods: 3,
            maxTeacherPeriodsPerWeek: 1,
        });
        expect(result).toBeNull();
    });
    it("considers both existing timetable lessons and the newly placed lesson", () => {
        const existingLesson = makePlacedLesson(makeLesson({
            id: "existing-lesson",
            assignmentId: "existing-assignment",
            teacherId: "teacher-2",
        }), firstPeriod);
        const newlyPlacedLesson = makePlacedLesson(makeLesson({
            id: "newly-placed-lesson",
            assignmentId: "new-assignment",
            teacherId: "teacher-3",
        }), secondPeriod);
        const candidateLesson = makeLesson({
            id: "candidate-lesson",
            assignmentId: "candidate-assignment",
            teacherId: "teacher-1",
        });
        const result = forwardCheck({
            domains: [
                makeDomain(candidateLesson, [
                    makeSlot({ period: firstPeriod }),
                    makeSlot({ period: secondPeriod }),
                    makeSlot({ period: thirdPeriod }),
                ]),
            ],
            placedLesson: newlyPlacedLesson,
            timetable: [existingLesson],
            maxConsecutivePeriods: 3,
            maxTeacherPeriodsPerWeek: 25,
        });
        expect(result).not.toBeNull();
        expect(result?.[0]?.slots).toEqual([makeSlot({ period: thirdPeriod })]);
    });
});
