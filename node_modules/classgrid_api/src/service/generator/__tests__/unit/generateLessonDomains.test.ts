import type {
  IDoubleSlot,
  ILessonUnit,
  ISlot,
} from "@/service/generator/generator.types.js";
import { generateLessonDomains } from "../../helper/generate-available-slots.js";

const makeLesson = (id: string, duration: 1 | 2): ILessonUnit => ({
  id,
  assignmentId: `assignment-${id}`,
  subjectId: `subject-${id}`,
  teacherId: `teacher-${id}`,
  classArmId: `class-${id}`,
  duration,
  maxPeriodsPerDay: 2,
  periodsPerWeek: 5,
  preferredTimeOfDay: null,
  restrictedTimeOfDay: "NONE",
});

describe("generateLessonDomains", () => {
  const singleSlot: ISlot = {
    day: "MONDAY",
    period: {
      id: "period-1",
      name: "Period 1",
      sequence: 1,
      startTime: "08:00",
      endTime: "09:00",
    },
  };
  const doubleSlot: IDoubleSlot = {
    day: "TUESDAY",
    firstPeriod: singleSlot.period,
    secondPeriod: {
      id: "period-2",
      name: "Period 2",
      sequence: 2,
      startTime: "09:00",
      endTime: "10:00",
    },
  };

  it("assigns single-period lessons single slots and double-period lessons double slots", () => {
    const singleLesson = makeLesson("single", 1);
    const doubleLesson = makeLesson("double", 2);

    expect(
      generateLessonDomains(
        [singleLesson, doubleLesson],
        [singleSlot],
        [doubleSlot],
      ),
    ).toEqual([
      { lesson: singleLesson, slots: [singleSlot] },
      { lesson: doubleLesson, slots: [doubleSlot] },
    ]);
  });

  it("returns no domains when there are no lesson units", () => {
    expect(generateLessonDomains([], [singleSlot], [doubleSlot])).toEqual([]);
  });
});
