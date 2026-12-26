import type {
  ILessonDomain,
  IPlacedLesson,
  ISlot,
} from "@/service/generator/generator.types.js";
import { orderValues } from "@/service/generator/solver/mrv.heuristic.js";

const period = (id: string, sequence: number): ISlot["period"] => ({
  id,
  name: `Period ${sequence}`,
  sequence,
  startTime: "08:00",
  endTime: "08:40",
});

const monday: ISlot = {
  day: "MONDAY",
  period: period("mon-p1", 1),
};

const tuesday: ISlot = {
  day: "TUESDAY",
  period: period("tue-p1", 1),
};

const targetDomain: Extract<ILessonDomain, { lesson: { duration: 1 } }> = {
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

const remainingDomain: ILessonDomain = {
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

const timetable: IPlacedLesson[] = [];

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
