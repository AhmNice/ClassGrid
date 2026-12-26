import { generateTimetable } from "../../generator.js";
import { makeTeachingAssignment, makeTeachingAssignments, makePeriod, } from "../../test-utils.js";
const makeInput = (overrides = {}) => ({
    days: ["MONDAY", "TUESDAY"],
    periods: [
        {
            id: "period-1",
            name: "Period 1",
            sequence: 1,
            kind: "LESSON",
            startTime: "08:00",
            endTime: "09:00",
            isActive: true,
            periodScheduleId: "schedule-1",
        },
        {
            id: "period-2",
            name: "Period 2",
            sequence: 2,
            kind: "LESSON",
            startTime: "09:00",
            endTime: "10:00",
            isActive: true,
            periodScheduleId: "schedule-1",
        },
    ],
    periodSchedules: [
        {
            id: "schedule-1",
            applicableDays: ["MONDAY", "TUESDAY"],
            isActive: true,
        },
    ],
    assignments: [makeTeachingAssignment({ periodsPerWeek: 2 })],
    teacherAvailability: [],
    timeOfDaySettings: { morningStartTime: "08:00", afternoonStartTime: "12:00" },
    defaultMaxPeriodsPerDay: 4,
    maxConsecutivePeriods: 3,
    maxTeacherPeriodsPerWeek: 25,
    ...overrides,
});
const getLongestConsecutiveStreak = (timetable, teacherId, day) => {
    const sequences = timetable
        .filter((lesson) => lesson.lesson.teacherId === teacherId && lesson.day === day)
        .flatMap((lesson) => lesson.periods.map((period) => period.sequence))
        .sort((a, b) => a - b);
    let longestStreak = 0;
    let currentStreak = 0;
    let previousSequence;
    for (const sequence of sequences) {
        currentStreak =
            previousSequence !== undefined && sequence === previousSequence + 1
                ? currentStreak + 1
                : 1;
        longestStreak = Math.max(longestStreak, currentStreak);
        previousSequence = sequence;
    }
    return longestStreak;
};
describe("generateTimetable integration test", () => {
    it("builds a timetable for valid assignments and schedule configuration", () => {
        const timetable = generateTimetable(makeInput());
        expect(timetable).toHaveLength(2);
        expect(timetable?.reduce((total, lesson) => total + lesson.periods.length, 0)).toBe(2);
        expect(new Set(timetable?.map((lesson) => lesson.day)).size).toBe(2);
    });
    it("places double-period assignments in adjacent periods", () => {
        const timetable = generateTimetable(makeInput({
            assignments: [
                makeTeachingAssignment({
                    periodsPerWeek: 2,
                    requiresDoublePeriod: true,
                }),
            ],
        }));
        expect(timetable).toHaveLength(1);
        expect(timetable?.[0]?.periods.map((period) => period.sequence)).toEqual([
            1, 2,
        ]);
    });
    it("returns null when the hard constraints leave no valid solution", () => {
        const input = makeInput({
            teacherAvailability: [
                {
                    teacherId: "teacher-1",
                    dayOfWeek: "MONDAY",
                    periodId: "period-1",
                    status: "UNAVAILABLE",
                },
                {
                    teacherId: "teacher-1",
                    dayOfWeek: "MONDAY",
                    periodId: "period-2",
                    status: "UNAVAILABLE",
                },
                {
                    teacherId: "teacher-1",
                    dayOfWeek: "TUESDAY",
                    periodId: "period-1",
                    status: "UNAVAILABLE",
                },
                {
                    teacherId: "teacher-1",
                    dayOfWeek: "TUESDAY",
                    periodId: "period-2",
                    status: "UNAVAILABLE",
                },
            ],
        });
        expect(generateTimetable(input)).toBeNull();
    });
    it("uses an available slot when other candidate slots are unavailable", () => {
        const timetable = generateTimetable(makeInput({
            assignments: [makeTeachingAssignment({ periodsPerWeek: 1 })],
            teacherAvailability: [
                {
                    teacherId: "teacher-1",
                    dayOfWeek: "MONDAY",
                    periodId: "period-1",
                    status: "UNAVAILABLE",
                },
            ],
        }));
        expect(timetable).toHaveLength(1);
        expect(timetable?.some((lesson) => lesson.day === "MONDAY" &&
            lesson.periods.some((period) => period.id === "period-1"))).toBe(false);
    });
    it("does not schedule inactive assignments", () => {
        const input = makeInput({
            assignments: [
                makeTeachingAssignment({
                    isActive: false,
                    periodsPerWeek: 0,
                    requiresDoublePeriod: true,
                }),
            ],
        });
        expect(generateTimetable(input)).toEqual([]);
    });
    it("throws when a class arm requires more weekly periods than available slots", () => {
        const input = makeInput({
            assignments: [
                makeTeachingAssignment({
                    id: "assignment-1",
                    classArmId: "class-arm-1",
                    periodsPerWeek: 3,
                }),
                makeTeachingAssignment({
                    id: "assignment-2",
                    classArmId: "class-arm-1",
                    subjectId: "subject-2",
                    periodsPerWeek: 2,
                }),
            ],
        });
        expect(() => generateTimetable(input)).toThrow("Class arm class-arm-1 requires 5 periods, but only 4 slots are available.");
    });
    it("throws when one assignment exceeds the configured teacher weekly maximum", () => {
        const input = makeInput({
            assignments: [
                makeTeachingAssignment({
                    periodsPerWeek: 19,
                }),
            ],
            maxTeacherPeriodsPerWeek: 18,
        });
        expect(() => generateTimetable(input)).toThrow("Assignment assignment-1 requires 19 periods per week, but the teacher maximum is 18.");
    });
    it("returns null when separate assignments collectively exceed a teacher's weekly maximum", () => {
        const input = makeInput({
            assignments: [
                makeTeachingAssignment({
                    id: "assignment-1",
                    classArmId: "class-arm-1",
                    periodsPerWeek: 2,
                }),
                makeTeachingAssignment({
                    id: "assignment-2",
                    subjectId: "subject-2",
                    classArmId: "class-arm-2",
                    periodsPerWeek: 2,
                }),
            ],
            maxTeacherPeriodsPerWeek: 3,
        });
        expect(generateTimetable(input)).toBeNull();
    });
    it("keeps generated lessons within each assignment's daily and weekly limits", () => {
        const assignment = makeTeachingAssignment({
            periodsPerWeek: 3,
            maxPeriodsPerDay: 2,
        });
        const timetable = generateTimetable(makeInput({ assignments: [assignment] }));
        expect(timetable).toHaveLength(3);
        expect(timetable?.filter((lesson) => lesson.lesson.assignmentId === assignment.id)).toHaveLength(3);
        for (const day of ["MONDAY", "TUESDAY"]) {
            const periodsOnDay = timetable
                ?.filter((lesson) => lesson.lesson.assignmentId === assignment.id &&
                lesson.day === day)
                .reduce((total, lesson) => total + lesson.periods.length, 0) ?? 0;
            expect(periodsOnDay).toBeLessThanOrEqual(2);
        }
    });
    it("does not overlap lessons for the same class arm or teacher", () => {
        const assignments = [
            makeTeachingAssignment({
                id: "assignment-1",
                classArmId: "class-arm-1",
                teacherId: "teacher-1",
                periodsPerWeek: 1,
            }),
            makeTeachingAssignment({
                id: "assignment-2",
                subjectId: "subject-2",
                classArmId: "class-arm-2",
                teacherId: "teacher-1",
                periodsPerWeek: 1,
            }),
            makeTeachingAssignment({
                id: "assignment-3",
                subjectId: "subject-3",
                classArmId: "class-arm-1",
                teacherId: "teacher-2",
                periodsPerWeek: 1,
            }),
        ];
        const timetable = generateTimetable(makeInput({ assignments }));
        expect(timetable).toHaveLength(3);
        for (let firstIndex = 0; firstIndex < (timetable?.length ?? 0); firstIndex++) {
            for (let secondIndex = firstIndex + 1; secondIndex < (timetable?.length ?? 0); secondIndex++) {
                const first = timetable[firstIndex];
                const second = timetable[secondIndex];
                const shareResource = first.lesson.classArmId === second.lesson.classArmId ||
                    first.lesson.teacherId === second.lesson.teacherId;
                const overlap = first.day === second.day &&
                    first.periods.some((firstPeriod) => second.periods.some((secondPeriod) => firstPeriod.startTime < secondPeriod.endTime &&
                        secondPeriod.startTime < firstPeriod.endTime));
                expect(shareResource && overlap).toBe(false);
            }
        }
    });
    it("prefers a teacher's preferred period when other constraints are equal", () => {
        const timetable = generateTimetable(makeInput({
            assignments: [makeTeachingAssignment({ periodsPerWeek: 1 })],
            teacherAvailability: [
                {
                    teacherId: "teacher-1",
                    dayOfWeek: "MONDAY",
                    periodId: "period-1",
                    status: "PREFERRED",
                },
            ],
        }));
        expect(timetable).toHaveLength(1);
        expect(timetable?.[0]?.day).toBe("MONDAY");
        expect(timetable?.[0]?.periods[0]?.id).toBe("period-1");
    });
    it("uses periods from the schedule that applies to each requested day", () => {
        const timetable = generateTimetable(makeInput({
            periods: [
                makePeriod({
                    id: "weekday-period",
                    name: "Weekday period",
                    sequence: 1,
                    startTime: "08:00",
                    endTime: "09:00",
                    periodScheduleId: "weekday-schedule",
                }),
                makePeriod({
                    id: "friday-period",
                    name: "Friday period",
                    sequence: 1,
                    startTime: "09:00",
                    endTime: "09:30",
                    periodScheduleId: "friday-schedule",
                }),
            ],
            periodSchedules: [
                {
                    id: "weekday-schedule",
                    applicableDays: ["MONDAY"],
                    isActive: true,
                },
                {
                    id: "friday-schedule",
                    applicableDays: ["TUESDAY"],
                    isActive: true,
                },
            ],
            assignments: [makeTeachingAssignment({ periodsPerWeek: 2 })],
        }));
        expect(timetable).toHaveLength(2);
        expect(timetable?.every((lesson) => lesson.periods.every((period) => lesson.day === "MONDAY"
            ? period.id === "weekday-period"
            : period.id === "friday-period"))).toBe(true);
    });
    it("fails capacity validation when requested days have no applicable schedule", () => {
        const input = makeInput({
            days: ["WEDNESDAY"],
            periodSchedules: [],
            assignments: [makeTeachingAssignment({ periodsPerWeek: 1 })],
        });
        expect(() => generateTimetable(input)).toThrow("Class arm class-1 requires 1 periods, but only 0 slots are available.");
    });
    it("throws when mandatory double periods exceed available adjacent pairs", () => {
        const input = makeInput({
            days: ["MONDAY"],
            periodSchedules: [
                {
                    id: "schedule-1",
                    applicableDays: ["MONDAY"],
                    isActive: true,
                },
            ],
            periods: [
                makePeriod({
                    id: "period-1",
                    name: "Period 1",
                    sequence: 1,
                    kind: "LESSON",
                    startTime: "08:00",
                    endTime: "09:00",
                    isActive: true,
                    periodScheduleId: "schedule-1",
                }),
                makePeriod({
                    id: "period-2",
                    name: "Period 2",
                    sequence: 2,
                    kind: "LESSON",
                    startTime: "09:00",
                    endTime: "10:00",
                    isActive: true,
                    periodScheduleId: "schedule-1",
                }),
                makePeriod({
                    id: "period-4",
                    name: "Period 4",
                    sequence: 4,
                    startTime: "10:00",
                    endTime: "11:00",
                    isActive: true,
                    periodScheduleId: "schedule-1",
                }),
                makePeriod({
                    id: "period-6",
                    name: "Period 6",
                    sequence: 6,
                    startTime: "11:00",
                    endTime: "12:00",
                    isActive: true,
                    periodScheduleId: "schedule-1",
                }),
                makePeriod({
                    id: "period-8",
                    name: "Period 8",
                    sequence: 8,
                    startTime: "12:00",
                    endTime: "13:00",
                    isActive: true,
                    periodScheduleId: "schedule-1",
                }),
                makePeriod({
                    id: "period-10",
                    name: "Period 10",
                    sequence: 10,
                    startTime: "14:00",
                    endTime: "15:00",
                    isActive: true,
                    periodScheduleId: "schedule-1",
                }),
            ],
            assignments: makeTeachingAssignments(3, {
                teacherId: "teacher-1",
                classArmId: "class-arm-1",
                periodsPerWeek: 2,
                requiresDoublePeriod: true,
            }),
            maxTeacherPeriodsPerWeek: 25,
        });
        expect(() => generateTimetable(input)).toThrow("Class arm class-arm-1 requires 3 double periods, but only 1 double slots are available.");
    });
    it("respects the maximum consecutive-period limit", () => {
        const timetable = generateTimetable(makeInput({
            assignments: [
                makeTeachingAssignment({
                    periodsPerWeek: 3,
                    maxPeriodsPerDay: 3,
                }),
            ],
            maxConsecutivePeriods: 2,
        }));
        expect(timetable).toHaveLength(3);
        for (const day of ["MONDAY", "TUESDAY"]) {
            expect(getLongestConsecutiveStreak(timetable ?? [], "teacher-1", day)).toBeLessThanOrEqual(2);
        }
    });
    it("returns null when all available periods would exceed the maximum consecutive-period limit", () => {
        const timetable = generateTimetable(makeInput({
            days: ["MONDAY"],
            periods: [
                makePeriod({
                    id: "period-1",
                    sequence: 1,
                    startTime: "08:00",
                    endTime: "09:00",
                }),
                makePeriod({
                    id: "period-2",
                    sequence: 2,
                    startTime: "09:00",
                    endTime: "10:00",
                }),
                makePeriod({
                    id: "period-3",
                    sequence: 3,
                    startTime: "10:00",
                    endTime: "11:00",
                }),
            ],
            periodSchedules: [
                {
                    id: "schedule-1",
                    applicableDays: ["MONDAY"],
                    isActive: true,
                },
            ],
            assignments: [
                makeTeachingAssignment({
                    periodsPerWeek: 3,
                    maxPeriodsPerDay: 3,
                }),
            ],
            maxConsecutivePeriods: 2,
        }));
        expect(timetable).toBeNull();
    });
});
