import type {
  IDoubleSlot,
  IGeneratorTeacherAvailability,
  ILessonDomain,
  ILessonUnit,
  IPlacedLesson,
  ISlot,
} from "@/service/generator/generator.types.js";
import {
  createPlacedLesson,
  filterDomain,
  isValidPlacement,
} from "@/service/generator/helper/lesson-domain.js";

const makeLesson = (overrides: Partial<ILessonUnit> = {}): ILessonUnit => ({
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

const makePeriod = (
  id: string,
  sequence: number,
  startTime: string,
  endTime: string,
) => ({ id, name: id, sequence, startTime, endTime });

const firstPeriod = makePeriod("period-1", 1, "08:00", "09:00");
const secondPeriod = makePeriod("period-2", 2, "09:00", "10:00");
const thirdPeriod = makePeriod("period-3", 3, "10:00", "11:00");

const makeSlot = (
  period: ISlot["period"],
  day: ISlot["day"] = "MONDAY",
): ISlot => ({ day, period });

const makeDoubleSlot = (
  first = firstPeriod,
  second = secondPeriod,
  day: IDoubleSlot["day"] = "MONDAY",
): IDoubleSlot => ({
  day,
  firstPeriod: first,
  secondPeriod: second,
});

const makePlacedLesson = (
  lesson: ILessonUnit,
  period: ISlot["period"],
  day: ISlot["day"] = "MONDAY",
): IPlacedLesson => ({ lesson, day, periods: [period] });

const makeSingleDomain = (
  lesson = makeLesson({ duration: 1 }),
  slots: ISlot[] = [makeSlot(firstPeriod), makeSlot(secondPeriod)],
): ILessonDomain => ({
  lesson: { ...lesson, duration: 1 },
  slots,
});

const makeDoubleDomain = (
  lesson = makeLesson({ duration: 2 }),
  slots: IDoubleSlot[] = [makeDoubleSlot()],
): ILessonDomain => ({
  lesson: { ...lesson, duration: 2 },
  slots,
});

describe("createPlacedLesson", () => {
  it("creates a placed single-period lesson", () => {
    const domain = makeSingleDomain();
    const slot = makeSlot(secondPeriod, "TUESDAY");

    expect(createPlacedLesson(domain, slot)).toEqual({
      lesson: domain.lesson,
      day: "TUESDAY",
      periods: [secondPeriod],
    });
  });

  it("creates a placed double-period lesson from both periods", () => {
    const domain = makeDoubleDomain();
    const slot = makeDoubleSlot(firstPeriod, secondPeriod, "WEDNESDAY");

    expect(createPlacedLesson(domain, slot)).toEqual({
      lesson: domain.lesson,
      day: "WEDNESDAY",
      periods: [firstPeriod, secondPeriod],
    });
  });
});

describe("isValidPlacement", () => {
  const candidateLesson = makeLesson({ duration: 1 });
  const candidate = makePlacedLesson(candidateLesson, secondPeriod);

  it("accepts a placement that satisfies all hard constraints", () => {
    expect(isValidPlacement({ candidate, timetable: [] })).toBe(true);
  });

  it("rejects a time conflict for the same class arm", () => {
    const existing = makePlacedLesson(
      makeLesson({
        id: "lesson-existing",
        assignmentId: "assignment-existing",
        teacherId: "teacher-2",
      }),
      secondPeriod,
    );

    expect(isValidPlacement({ candidate, timetable: [existing] })).toBe(false);
  });

  it("rejects a time conflict for the same teacher in another class arm", () => {
    const existing = makePlacedLesson(
      makeLesson({
        id: "lesson-existing",
        assignmentId: "assignment-existing",
        classArmId: "class-2",
      }),
      secondPeriod,
    );

    expect(isValidPlacement({ candidate, timetable: [existing] })).toBe(false);
  });

  it("rejects a placement that exceeds the assignment daily limit", () => {
    const limitedLesson = makeLesson({
      duration: 1,
      maxPeriodsPerDay: 1,
    });
    const existing = makePlacedLesson(limitedLesson, firstPeriod);
    const limitedCandidate = makePlacedLesson(limitedLesson, secondPeriod);

    expect(
      isValidPlacement({
        candidate: limitedCandidate,
        timetable: [existing],
      }),
    ).toBe(false);
  });

  it("rejects a placement that exceeds the assignment weekly limit", () => {
    const lesson = makeLesson({ periodsPerWeek: 1 });
    const existing = makePlacedLesson(lesson, firstPeriod, "TUESDAY");
    const next = makePlacedLesson(lesson, secondPeriod, "WEDNESDAY");

    expect(isValidPlacement({ candidate: next, timetable: [existing] })).toBe(
      false,
    );
  });

  it("rejects a placement that exceeds the teacher consecutive-period limit", () => {
    const existing = makePlacedLesson(
      makeLesson({
        id: "lesson-existing",
        assignmentId: "assignment-existing",
        classArmId: "class-2",
      }),
      firstPeriod,
    );

    expect(
      isValidPlacement({
        candidate,
        timetable: [existing],
        maxConsecutivePeriods: 1,
      }),
    ).toBe(false);
  });

  it("rejects a placement that exceeds the teacher weekly limit", () => {
    const existing = makePlacedLesson(
      makeLesson({
        id: "lesson-existing",
        assignmentId: "assignment-existing",
        classArmId: "class-2",
      }),
      firstPeriod,
      "TUESDAY",
    );

    expect(
      isValidPlacement({
        candidate,
        timetable: [existing],
        maxTeacherPeriodsPerWeek: 1,
      }),
    ).toBe(false);
  });

  it("rejects a placement during the teacher's unavailable period", () => {
    const teacherAvailability: IGeneratorTeacherAvailability[] = [
      {
        teacherId: candidateLesson.teacherId,
        dayOfWeek: "MONDAY",
        periodId: secondPeriod.id,
        status: "UNAVAILABLE",
      },
    ];

    expect(
      isValidPlacement({
        candidate,
        timetable: [],
        teacherAvailability,
      }),
    ).toBe(false);
  });

  it("allows a placement during a preferred period", () => {
    const teacherAvailability: IGeneratorTeacherAvailability[] = [
      {
        teacherId: candidateLesson.teacherId,
        dayOfWeek: "MONDAY",
        periodId: secondPeriod.id,
        status: "PREFERRED",
      },
    ];

    expect(
      isValidPlacement({
        candidate,
        timetable: [],
        teacherAvailability,
      }),
    ).toBe(true);
  });
});

describe("filterDomain", () => {
  it("filters conflicting single-period slots and preserves the source domain", () => {
    const domain = makeSingleDomain();
    const existing = makePlacedLesson(
      makeLesson({
        id: "lesson-existing",
        assignmentId: "assignment-existing",
      }),
      firstPeriod,
    );

    const filtered = filterDomain({ domain, timetable: [existing] });

    expect(filtered.slots).toEqual([makeSlot(secondPeriod)]);
    expect(domain.slots).toEqual([
      makeSlot(firstPeriod),
      makeSlot(secondPeriod),
    ]);
  });

  it("filters conflicting double-period slots", () => {
    const domain = makeDoubleDomain(makeLesson({ duration: 2 }), [
      makeDoubleSlot(firstPeriod, secondPeriod),
      makeDoubleSlot(secondPeriod, thirdPeriod),
    ]);
    const existing = makePlacedLesson(
      makeLesson({
        id: "lesson-existing",
        assignmentId: "assignment-existing",
      }),
      firstPeriod,
    );

    expect(filterDomain({ domain, timetable: [existing] }).slots).toEqual([
      makeDoubleSlot(secondPeriod, thirdPeriod),
    ]);
  });

  it("forwards availability and teacher limits when filtering", () => {
    const domain = makeSingleDomain();
    const teacherAvailability: IGeneratorTeacherAvailability[] = [
      {
        teacherId: domain.lesson.teacherId,
        dayOfWeek: "MONDAY",
        periodId: firstPeriod.id,
        status: "UNAVAILABLE",
      },
    ];

    expect(
      filterDomain({
        domain,
        timetable: [],
        maxConsecutivePeriods: 2,
        maxTeacherPeriodsPerWeek: 20,
        teacherAvailability,
      }).slots,
    ).toEqual([makeSlot(secondPeriod)]);
  });

  it("returns an empty slot domain when every placement is invalid", () => {
    const domain = makeSingleDomain(makeLesson({ duration: 1 }), [
      makeSlot(firstPeriod),
    ]);
    const existing = makePlacedLesson(
      makeLesson({
        id: "lesson-existing",
        assignmentId: "assignment-existing",
      }),
      firstPeriod,
    );

    expect(filterDomain({ domain, timetable: [existing] }).slots).toEqual([]);
  });
});
