import { orderValues } from "./service/generator/solver/mrv.heuristic.js";
const period = (id, sequence) => ({
    id,
    name: `Period ${sequence}`,
    sequence,
    startTime: "08:00",
    endTime: "08:40",
});
const monday = {
    day: "MONDAY",
    period: period("mon-p1", 1),
};
const tuesday = {
    day: "TUESDAY",
    period: period("tue-p1", 1),
};
const targetDomain = {
    lesson: {
        id: "target",
        assignmentId: "assignment-target",
        subjectId: "math",
        teacherId: "teacher-1",
        classArmId: "class-1",
        duration: 1,
        maxPeriodsPerDay: 2,
        periodsPerWeek: 5,
        preferredTimeOfDay: null,
        restrictedTimeOfDay: "NONE",
    },
    slots: [monday, tuesday],
};
const remainingDomain = {
    lesson: {
        id: "remaining",
        assignmentId: "assignment-remaining",
        subjectId: "english",
        teacherId: "teacher-1",
        classArmId: "class-2",
        duration: 1,
        maxPeriodsPerDay: 2,
        periodsPerWeek: 5,
        preferredTimeOfDay: null,
        restrictedTimeOfDay: "NONE",
    },
    slots: [monday],
};
const timetable = [];
const orderedSlots = orderValues({
    domain: targetDomain,
    remainingDomains: [remainingDomain],
    timetable,
    availableSlots: [monday, tuesday],
    maxConsecutivePeriods: 3,
    maxTeacherPeriodsPerWeek: 25,
    teacherAvailability: [],
});
console.log("Target slots:");
console.dir(targetDomain.slots, { depth: null });
console.log("Remaining domain:");
console.dir(remainingDomain, { depth: null });
console.log("Ordered candidates:");
console.dir(orderedSlots, { depth: null });
