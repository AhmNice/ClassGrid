import type {
  ILessonDomain,
  IPlacedLesson,
  ISlot,
} from "@/service/generator/generator.types.js";
import {
  calculateDegree,
  orderValues,
  selectNextLesson,
} from "../../solver/mrv.heuristic.js";

describe("calculateDegree", () => {
  const lesson = (
    id: string,
    teacherId: string,
    classArmId: string,
  ): ILessonDomain => ({
    lesson: {
      id,
      assignmentId: `assignment-${id}`,
      subjectId: `subject-${id}`,
      teacherId,
      classArmId,
      duration: 1,
      maxPeriodsPerDay: 2,
      periodsPerWeek: 5,
    },
    slots: [],
  });

  it("counts other lessons sharing the teacher or class arm", () => {
    const target = lesson("target", "teacher-1", "class-1");
    const sameTeacher = lesson("same-teacher", "teacher-1", "class-2");
    const sameClassArm = lesson("same-class", "teacher-2", "class-1");
    const unrelated = lesson("unrelated", "teacher-3", "class-3");

    expect(
      calculateDegree(target, [target, sameTeacher, sameClassArm, unrelated]),
    ).toBe(2);
  });

  it("counts a peer once when it shares both teacher and class arm", () => {
    const target = lesson("target", "teacher-1", "class-1");
    const peer = lesson("peer", "teacher-1", "class-1");

    expect(calculateDegree(target, [target, peer])).toBe(1);
  });
});

describe("orderValues", () => {
  const period = (id: string): ISlot["period"] => ({
    id,
    name: id,
    sequence: Number(id.replace("period-", "")),
    startTime: `${String(7 + Number(id.replace("period-", ""))).padStart(2, "0")}:00`,
    endTime: `${String(8 + Number(id.replace("period-", ""))).padStart(2, "0")}:00`,
  });

  const slot = (day: ISlot["day"], periodId: string): ISlot => ({
    day,
    period: period(periodId),
  });

  const lesson = (
    id: string,
    teacherId: string,
  ): Extract<ILessonDomain, { lesson: { duration: 1 } }>["lesson"] => ({
    id,
    assignmentId: `assignment-${id}`,
    subjectId: `subject-${id}`,
    teacherId,
    classArmId: `class-${id}`,
    duration: 1,
    maxPeriodsPerDay: 2,
    periodsPerWeek: 5,
  });

  it("orders the slot that removes fewer remaining options first", () => {
    const targetDomain = {
      lesson: lesson("target", "teacher-1"),
      slots: [slot("MONDAY", "period-1"), slot("TUESDAY", "period-1")],
    } satisfies Extract<ILessonDomain, { lesson: { duration: 1 } }>;

    const remainingDomains: ILessonDomain[] = [
      {
        lesson: lesson("remaining", "teacher-1"),
        slots: [slot("MONDAY", "period-1"), slot("WEDNESDAY", "period-1")],
      },
    ];

    const timetable: IPlacedLesson[] = [];

    const orderedCandidates = orderValues({
      domain: targetDomain,
      remainingDomains,
      timetable,
      availableSlots: targetDomain.slots,
      maxConsecutivePeriods: 3,
      maxTeacherPeriodsPerWeek: 25,
      teacherAvailability: [
        {
          teacherId: "teacher-1",
          dayOfWeek: "MONDAY",
          periodId: "period-1",
          status: "PREFERRED",
        },
      ],
    });

    expect(orderedCandidates.map(({ slot }) => slot.day)).toEqual([
      "TUESDAY",
      "MONDAY",
    ]);
    expect(orderedCandidates[0]?.remainingDomains[0]?.slots).toEqual([
      slot("MONDAY", "period-1"),
      slot("WEDNESDAY", "period-1"),
    ]);
    expect(orderedCandidates[1]?.remainingDomains[0]?.slots).toEqual([
      slot("WEDNESDAY", "period-1"),
    ]);
  });

  it("rejects candidates that leave a remaining domain empty", () => {
    const targetDomain = {
      lesson: lesson("target", "teacher-1"),
      slots: [slot("MONDAY", "period-1"), slot("TUESDAY", "period-1")],
    } satisfies Extract<ILessonDomain, { lesson: { duration: 1 } }>;
    const remainingDomains: ILessonDomain[] = [
      {
        lesson: lesson("remaining", "teacher-1"),
        slots: [slot("MONDAY", "period-1")],
      },
    ];

    const orderedCandidates = orderValues({
      domain: targetDomain,
      remainingDomains,
      timetable: [],
      availableSlots: targetDomain.slots,
      maxConsecutivePeriods: 3,
      maxTeacherPeriodsPerWeek: 25,
      teacherAvailability: [],
    });

    expect(
      orderedCandidates.map(({ slot: candidateSlot }) => candidateSlot.day),
    ).toEqual(["TUESDAY"]);
  });

  it("prioritizes teacher preference after the LCV score", () => {
    const monday = slot("MONDAY", "period-1");
    const tuesday = slot("TUESDAY", "period-1");
    const targetDomain = {
      lesson: lesson("target", "teacher-1"),
      slots: [monday, tuesday],
    } satisfies Extract<ILessonDomain, { lesson: { duration: 1 } }>;
    const timetable: IPlacedLesson[] = [
      {
        lesson: {
          ...lesson("existing", "teacher-2"),
          assignmentId: "assignment-target",
          classArmId: targetDomain.lesson.classArmId,
        },
        day: "MONDAY",
        periods: [period("period-3")],
      },
    ];

    const orderedCandidates = orderValues({
      domain: targetDomain,
      remainingDomains: [],
      timetable,
      availableSlots: targetDomain.slots,
      maxConsecutivePeriods: 3,
      maxTeacherPeriodsPerWeek: 25,
      teacherAvailability: [
        {
          teacherId: "teacher-1",
          dayOfWeek: "MONDAY",
          periodId: "period-1",
          status: "PREFERRED",
        },
      ],
    });

    expect(
      orderedCandidates.map(({ slot: candidateSlot }) => candidateSlot),
    ).toEqual([monday, tuesday]);
  });

  it("uses distribution gain before fewer timetable gaps", () => {
    const existingPeriod = period("period-1");
    const monday = slot("MONDAY", "period-2");
    const tuesday = slot("TUESDAY", "period-3");
    const targetDomain = {
      lesson: {
        ...lesson("target", "teacher-1"),
        assignmentId: "shared-assignment",
      },
      slots: [monday, tuesday],
    } satisfies Extract<ILessonDomain, { lesson: { duration: 1 } }>;
    const timetable: IPlacedLesson[] = [
      {
        lesson: {
          ...lesson("existing", "teacher-2"),
          assignmentId: "shared-assignment",
          classArmId: targetDomain.lesson.classArmId,
        },
        day: "MONDAY",
        periods: [existingPeriod],
      },
      {
        lesson: {
          ...lesson("existing-tuesday", "teacher-3"),
          classArmId: targetDomain.lesson.classArmId,
        },
        day: "TUESDAY",
        periods: [existingPeriod],
      },
    ];
    const availableSlots = [
      slot("MONDAY", "period-1"),
      monday,
      slot("TUESDAY", "period-1"),
      slot("TUESDAY", "period-2"),
      slot("MONDAY", "period-3"),
      tuesday,
    ];

    const orderedCandidates = orderValues({
      domain: targetDomain,
      remainingDomains: [],
      timetable,
      availableSlots,
      maxConsecutivePeriods: 3,
      maxTeacherPeriodsPerWeek: 25,
      teacherAvailability: [],
    });

    expect(
      orderedCandidates.map(({ slot: candidateSlot }) => candidateSlot),
    ).toEqual([tuesday, monday]);
  });

  it("uses fewer timetable gaps as the final tie-breaker", () => {
    const period1 = period("period-1");
    const mondayPeriod2 = slot("MONDAY", "period-2");
    const tuesdayPeriod3 = slot("TUESDAY", "period-3");
    const targetDomain = {
      lesson: lesson("target", "teacher-1"),
      slots: [mondayPeriod2, tuesdayPeriod3],
    } satisfies Extract<ILessonDomain, { lesson: { duration: 1 } }>;
    const timetable: IPlacedLesson[] = [
      {
        lesson: {
          ...lesson("existing", "teacher-2"),
          classArmId: targetDomain.lesson.classArmId,
        },
        day: "MONDAY",
        periods: [period1],
      },
      {
        lesson: {
          ...lesson("existing-tuesday", "teacher-3"),
          classArmId: targetDomain.lesson.classArmId,
        },
        day: "TUESDAY",
        periods: [period1],
      },
    ];

    const orderedCandidates = orderValues({
      domain: targetDomain,
      remainingDomains: [],
      timetable,
      availableSlots: [
        slot("MONDAY", "period-1"),
        mondayPeriod2,
        slot("TUESDAY", "period-1"),
        slot("TUESDAY", "period-2"),
        tuesdayPeriod3,
      ],
      maxConsecutivePeriods: 3,
      maxTeacherPeriodsPerWeek: 25,
      teacherAvailability: [],
    });

    expect(
      orderedCandidates.map(({ slot: candidateSlot }) => candidateSlot),
    ).toEqual([mondayPeriod2, tuesdayPeriod3]);
  });
});

describe("selectNextLesson", () => {
  const period = (id: string): ISlot["period"] => ({
    id,
    name: id,
    sequence: Number(id.replace("period-", "")),
    startTime: "08:00",
    endTime: "09:00",
  });

  const slot = (day: ISlot["day"], periodId: string): ISlot => ({
    day,
    period: period(periodId),
  });

  const lesson = (
    id: string,
    teacherId: string,
  ): Extract<ILessonDomain, { lesson: { duration: 1 } }>["lesson"] => ({
    id,
    assignmentId: `assignment-${id}`,
    subjectId: `subject-${id}`,
    teacherId,
    classArmId: `class-${id}`,
    duration: 1,
    maxPeriodsPerDay: 2,
    periodsPerWeek: 5,
  });

  it("returns null when the domains array is empty", () => {
    expect(selectNextLesson([])).toBeNull();
  });

  it("returns null when any domain has no available slots", () => {
    const availableDomain: ILessonDomain = {
      lesson: lesson("available", "teacher-1"),
      slots: [slot("MONDAY", "period-1")],
    };
    const emptyDomain: ILessonDomain = {
      lesson: lesson("unavailable", "teacher-2"),
      slots: [],
    };

    expect(selectNextLesson([availableDomain, emptyDomain])).toBeNull();
  });

  it("selects the lesson with the fewest available slots", () => {
    const flexibleDomain: ILessonDomain = {
      lesson: lesson("flexible", "teacher-1"),
      slots: [
        slot("MONDAY", "period-1"),
        slot("TUESDAY", "period-1"),
        slot("WEDNESDAY", "period-1"),
      ],
    };

    const constrainedDomain: ILessonDomain = {
      lesson: lesson("constrained", "teacher-2"),
      slots: [slot("MONDAY", "period-2")],
    };

    const selected = selectNextLesson([flexibleDomain, constrainedDomain]);

    expect(selected?.lesson.id).toBe("constrained");
  });

  it("selects the lesson with the highest degree when domain sizes are equal", () => {
    const highDegreeLesson: ILessonDomain = {
      lesson: {
        ...lesson("high-degree", "teacher-1"),
        classArmId: "class-1",
      },
      slots: [slot("MONDAY", "period-1"), slot("TUESDAY", "period-1")],
    };

    const lowDegreeLesson: ILessonDomain = {
      lesson: {
        ...lesson("low-degree", "teacher-2"),
        classArmId: "class-2",
      },
      slots: [slot("MONDAY", "period-2"), slot("TUESDAY", "period-2")],
    };

    const remainingDomains: ILessonDomain[] = [
      {
        lesson: lesson("peer-1", "teacher-1"),
        slots: [slot("MONDAY", "period-3"), slot("TUESDAY", "period-3")],
      },
      {
        lesson: lesson("peer-2", "teacher-1"),
        slots: [slot("MONDAY", "period-4"), slot("TUESDAY", "period-4")],
      },
      {
        lesson: {
          ...lesson("peer-3", "teacher-3"),
          classArmId: "class-1",
        },
        slots: [slot("MONDAY", "period-5"), slot("TUESDAY", "period-5")],
      },
    ];

    const selected = selectNextLesson([
      lowDegreeLesson,
      highDegreeLesson,
      ...remainingDomains,
    ]);

    expect(selected?.lesson.id).toBe("high-degree");
  });
});
