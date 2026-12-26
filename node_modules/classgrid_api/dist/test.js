import { backtrack } from "./service/generator/solver/backtracking.js";
import { generateLessonDomains, generateLessonUnits, generateAvailableDoubleSlots, } from "./service/generator/helper/generator.helper.js";
const slots = [
    // Monday
    {
        day: "MONDAY",
        period: {
            id: "mon-p1",
            name: "Period 1",
            sequence: 1,
            startTime: "08:00",
            endTime: "08:40",
        },
    },
    {
        day: "MONDAY",
        period: {
            id: "mon-p2",
            name: "Period 2",
            sequence: 2,
            startTime: "08:40",
            endTime: "09:20",
        },
    },
    {
        day: "MONDAY",
        period: {
            id: "mon-p3",
            name: "Period 3",
            sequence: 3,
            startTime: "09:20",
            endTime: "10:00",
        },
    },
    // Tuesday
    {
        day: "TUESDAY",
        period: {
            id: "tue-p1",
            name: "Period 1",
            sequence: 1,
            startTime: "08:00",
            endTime: "08:40",
        },
    },
    {
        day: "TUESDAY",
        period: {
            id: "tue-p2",
            name: "Period 2",
            sequence: 2,
            startTime: "08:40",
            endTime: "09:20",
        },
    },
    {
        day: "TUESDAY",
        period: {
            id: "tue-p3",
            name: "Period 3",
            sequence: 3,
            startTime: "09:20",
            endTime: "10:00",
        },
    },
    {
        day: "TUESDAY",
        period: {
            id: "tue-p4",
            name: "Period 4",
            sequence: 4,
            startTime: "10:00",
            endTime: "10:40",
        },
    },
    // Wednesday
    {
        day: "WEDNESDAY",
        period: {
            id: "wed-p1",
            name: "Period 1",
            sequence: 1,
            startTime: "08:00",
            endTime: "08:40",
        },
    },
    {
        day: "WEDNESDAY",
        period: {
            id: "wed-p2",
            name: "Period 2",
            sequence: 2,
            startTime: "08:40",
            endTime: "09:20",
        },
    },
    {
        day: "WEDNESDAY",
        period: {
            id: "wed-p3",
            name: "Period 3",
            sequence: 3,
            startTime: "09:20",
            endTime: "10:00",
        },
    },
    {
        day: "WEDNESDAY",
        period: {
            id: "wed-p4",
            name: "Period 4",
            sequence: 4,
            startTime: "10:00",
            endTime: "10:40",
        },
    },
];
const assignments = [
    {
        id: "assignment-1",
        teacherId: "teacher-1",
        subjectId: "math",
        subjectName: "Mathematics",
        classArmId: "jss1a",
        periodsPerWeek: 6,
        isActive: true,
        requiresDoublePeriod: true,
        maxPeriodsPerDay: 2,
        preferredTimeOfDay: null,
        restrictedTimeOfDay: "NONE",
    },
    {
        id: "assignment-2",
        teacherId: "teacher-1",
        subjectId: "english",
        subjectName: "English",
        classArmId: "jss1b",
        periodsPerWeek: 3,
        isActive: true,
        requiresDoublePeriod: false,
        maxPeriodsPerDay: 2,
        preferredTimeOfDay: null,
        restrictedTimeOfDay: "NONE",
    },
    {
        id: "assignment-3",
        teacherId: "teacher-2",
        subjectId: "biology",
        subjectName: "Biology",
        classArmId: "jss1b",
        periodsPerWeek: 3,
        isActive: true,
        requiresDoublePeriod: false,
        maxPeriodsPerDay: 2,
        preferredTimeOfDay: null,
        restrictedTimeOfDay: "NONE",
    },
];
const lessonUnits = generateLessonUnits(assignments, 2);
const doubleSlots = generateAvailableDoubleSlots(slots);
const domains = generateLessonDomains(lessonUnits, slots, doubleSlots);
console.log("Generated lesson units:");
console.dir(lessonUnits, { depth: null });
console.log("Generated domains:");
console.dir(domains, { depth: null });
const timetable = [];
const teacherAvailability = [
    {
        teacherId: "teacher-1",
        dayOfWeek: "MONDAY",
        periodId: "mon-p1",
        status: "PREFERRED",
    },
    {
        teacherId: "teacher-1",
        dayOfWeek: "MONDAY",
        periodId: "mon-p2",
        status: "PREFERRED",
    },
];
const solved = backtrack({
    domains,
    timetable,
    availableSlots: slots,
    maxConsecutivePeriods: 3,
    maxTeacherPeriodsPerWeek: 25,
    teacherAvailability,
});
console.log("Solved:", solved);
console.log("Scheduled periods:", timetable.reduce((total, lesson) => total + lesson.periods.length, 0));
console.dir(timetable, { depth: null });
