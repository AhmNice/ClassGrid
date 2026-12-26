import type {
  ILessonDomain,
  ISlot,
} from "@/service/generator/generator.types.js";
import { createPlacedLesson } from "@/service/generator/helper/generator.helper.js";
import {
  calculateDistributionGain,
  calculateDistributionScore,
  calculatePeriodDistributionGain,
  calculatePeriodDistributionScore,
  countTeachingDays,
} from "@/service/generator/optimization/scoring.js";

const makePlacedLesson = (
  id: string,
  assignmentId: string,
  day: ISlot["day"],
) => {
  const lesson = {
    id,
    assignmentId,
    subjectId: `subject-${id}`,
    teacherId: `teacher-${id}`,
    classArmId: `class-${id}`,
    duration: 1,
    maxPeriodsPerDay: 2,
    periodsPerWeek: 5,
    preferredTimeOfDay: "MORNING",
    restrictedTimeOfDay: "NONE",
  } satisfies Extract<ILessonDomain, { lesson: { duration: 1 } }>["lesson"];

  const domain: Extract<ILessonDomain, { lesson: { duration: 1 } }> = {
    lesson,
    slots: [],
  };

  const slot: ISlot = {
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

const withPeriods = (
  placedLesson: ReturnType<typeof makePlacedLesson>,
  sequences: number[],
) => ({
  ...placedLesson,
  periods: sequences.map((sequence) => ({
    ...placedLesson.periods[0],
    sequence,
  })),
});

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

describe("calculatePeriodDistributionScore", () => {
  it("sums squared counts for each period position", () => {
    const timetable = [
      withPeriods(makePlacedLesson("lesson-1", "assignment-1", "MONDAY"), [1]),
      withPeriods(makePlacedLesson("lesson-2", "assignment-1", "TUESDAY"), [1]),
      withPeriods(
        makePlacedLesson("lesson-3", "assignment-1", "WEDNESDAY"),
        [2],
      ),
      withPeriods(
        makePlacedLesson("lesson-4", "assignment-2", "THURSDAY"),
        [1, 2],
      ),
    ];

    expect(calculatePeriodDistributionScore(timetable, "assignment-1")).toBe(5);
  });

  it("returns zero when the assignment has no placed lessons", () => {
    expect(calculatePeriodDistributionScore([], "assignment-1")).toBe(0);
  });
});

describe("calculatePeriodDistributionGain", () => {
  it("returns the negative marginal concentration penalty", () => {
    const timetable = [
      withPeriods(makePlacedLesson("lesson-1", "assignment-1", "MONDAY"), [1]),
      withPeriods(makePlacedLesson("lesson-2", "assignment-1", "TUESDAY"), [1]),
      withPeriods(
        makePlacedLesson("lesson-3", "assignment-1", "WEDNESDAY"),
        [2],
      ),
      withPeriods(
        makePlacedLesson("lesson-4", "assignment-2", "THURSDAY"),
        [1, 3],
      ),
    ];
    const candidate = withPeriods(
      makePlacedLesson("lesson-5", "assignment-1", "THURSDAY"),
      [1, 3],
    );

    expect(calculatePeriodDistributionGain(timetable, candidate)).toBe(-6);
  });

  it("counts both positions of a double period", () => {
    const timetable = [
      withPeriods(makePlacedLesson("lesson-1", "assignment-1", "MONDAY"), [1]),
    ];
    const candidate = withPeriods(
      makePlacedLesson("lesson-2", "assignment-1", "TUESDAY"),
      [1, 2],
    );

    expect(calculatePeriodDistributionGain(timetable, candidate)).toBe(-4);
  });

  it("returns negative one for an empty timetable", () => {
    const candidate = withPeriods(
      makePlacedLesson("lesson-1", "assignment-1", "MONDAY"),
      [1],
    );

    expect(calculatePeriodDistributionGain([], candidate)).toBe(-1);
  });

  it("gives a better gain to an underused period position", () => {
    const timetable = [
      withPeriods(makePlacedLesson("lesson-1", "assignment-1", "MONDAY"), [1]),
      withPeriods(makePlacedLesson("lesson-2", "assignment-1", "TUESDAY"), [1]),
      withPeriods(
        makePlacedLesson("lesson-3", "assignment-1", "WEDNESDAY"),
        [1],
      ),
    ];

    const crowdedCandidate = withPeriods(
      makePlacedLesson("lesson-4", "assignment-1", "THURSDAY"),
      [1],
    );

    const underusedCandidate = withPeriods(
      makePlacedLesson("lesson-5", "assignment-1", "FRIDAY"),
      [2],
    );

    expect(
      calculatePeriodDistributionGain(timetable, underusedCandidate),
    ).toBeGreaterThan(
      calculatePeriodDistributionGain(timetable, crowdedCandidate),
    );
  });

  it("counts both positions occupied by a double period", () => {
    const timetable = [
      withPeriods(
        makePlacedLesson("lesson-1", "assignment-1", "MONDAY"),
        [2, 3],
      ),
    ];

    expect(calculatePeriodDistributionScore(timetable, "assignment-1")).toBe(2);
  });
});
