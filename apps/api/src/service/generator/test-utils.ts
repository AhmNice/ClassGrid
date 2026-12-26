import type {
  IDoubleSlot,
  IGeneratorPeriod,
  IGeneratorTeachingAssignment,
  ILessonUnit,
  ISlot,
} from "@/service/generator/generator.types.js";

/**
 * Creates a mock teaching assignment with sensible defaults.
 *
 * Defaults to an active single-period assignment.
 *
 * @param overrides - Partial fields to override on the default assignment.
 * @returns A complete IGeneratorTeachingAssignment fixture.
 */
export const makeTeachingAssignment = (
  overrides: Partial<IGeneratorTeachingAssignment> = {},
): IGeneratorTeachingAssignment => ({
  id: "assignment-1",
  subjectId: "subject-1",
  teacherId: "teacher-1",
  subjectName: "Test subject",
  classArmId: "class-1",
  periodsPerWeek: 3,
  requiresDoublePeriod: false,
  isActive: true,
  maxPeriodsPerDay: null,
  preferredTimeOfDay: null,
  restrictedTimeOfDay: "NONE",
  ...overrides,
});

/**
 * Creates multiple teaching assignments with unique assignment and subject IDs.
 *
 * Explicit overrides can be used to share values such as teacherId and classArmId.
 *
 * @param count - Number of assignments to create.
 * @param overrides - Fields to override on each assignment.
 * @returns An array of teaching assignment fixtures.
 */
export const makeTeachingAssignments = (
  count: number,
  overrides: Partial<IGeneratorTeachingAssignment> = {},
): IGeneratorTeachingAssignment[] => {
  return Array.from({ length: count }, (_, index) => {
    return makeTeachingAssignment({
      id: `assignment-${index + 1}`,
      subjectId: `subject-${index + 1}`,
      ...overrides,
    });
  });
};

/**
 * Creates a single mock timetable slot on MONDAY.
 *
 * @param overrides - Partial fields to override on the default slot.
 * @returns A complete ISlot fixture.
 */
export const makeSlot = (overrides: Partial<ISlot> = {}): ISlot => ({
  day: "MONDAY",
  period: {
    id: "slot-1",
    name: "Period 1",
    sequence: 1,
    startTime: "08:00",
    endTime: "09:00",
  },
  ...overrides,
});

/**
 * Generates consecutive one-hour mock slots on MONDAY starting at 08:00.
 *
 * Each slot receives a unique ID, name, and sequence.
 *
 * @param count - Number of slots to create.
 * @returns An array of ISlot fixtures.
 */
export const makeSlots = (count: number): ISlot[] => {
  return Array.from({ length: count }, (_, index) => {
    const startHour = 8 + index;

    return makeSlot({
      period: {
        id: `slot-${index + 1}`,
        name: `Period ${index + 1}`,
        sequence: index + 1,
        startTime: `${String(startHour).padStart(2, "0")}:00`,
        endTime: `${String(startHour + 1).padStart(2, "0")}:00`,
      },
    });
  });
};

/**
 * Generates double-slot fixtures on MONDAY.
 *
 * Each pair contains two contiguous 40-minute periods.
 * Consecutive pairs are separated by a 40-minute gap.
 *
 * @param count - Number of double slots to create.
 * @returns An array of IDoubleSlot fixtures.
 */
export const makeDoubleSlots = (count: number): IDoubleSlot[] => {
  return Array.from({ length: count }, (_, index) => {
    const startMinutes = 8 * 60 + index * 120;

    const formatTime = (totalMinutes: number): string => {
      const hours = Math.floor(totalMinutes / 60);
      const minutes = totalMinutes % 60;

      return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
    };

    const firstSequence = index * 2 + 1;

    const firstPeriod = {
      id: `period-${firstSequence}`,
      name: `Period ${firstSequence}`,
      sequence: firstSequence,
      startTime: formatTime(startMinutes),
      endTime: formatTime(startMinutes + 40),
    };

    const secondSequence = firstSequence + 1;

    const secondPeriod = {
      id: `period-${secondSequence}`,
      name: `Period ${secondSequence}`,
      sequence: secondSequence,
      startTime: firstPeriod.endTime,
      endTime: formatTime(startMinutes + 80),
    };

    return {
      day: "MONDAY",
      firstPeriod,
      secondPeriod,
    };
  });
};

/**
 * Asserts that generated lesson units contain the expected assignment metadata.
 *
 * @param lessonUnits - Generated lesson units to inspect.
 * @param assignment - Source teaching assignment.
 * @param maxPeriodsPerDay - Expected effective daily period limit.
 */
export const expectLessonMetadata = (
  lessonUnits: Pick<
    ILessonUnit,
    | "assignmentId"
    | "subjectId"
    | "teacherId"
    | "classArmId"
    | "maxPeriodsPerDay"
    | "periodsPerWeek"
  >[],
  assignment: IGeneratorTeachingAssignment,
  maxPeriodsPerDay: number,
): void => {
  for (const unit of lessonUnits) {
    expect(unit).toEqual(
      expect.objectContaining({
        assignmentId: assignment.id,
        subjectId: assignment.subjectId,
        teacherId: assignment.teacherId,
        classArmId: assignment.classArmId,
        maxPeriodsPerDay,
        periodsPerWeek: assignment.periodsPerWeek,
      }),
    );
  }
};

/**
 * Generates mock lesson periods on the same schedule.
 *
 * The optional skipSequence omits one sequence number while preserving
 * the requested number of periods.
 *
 * @param count - Number of periods to create.
 * @param skipSequence - Optional sequence number to skip.
 * @returns An array of IGeneratorPeriod fixtures.
 */
export const makePeriods = (
  count: number,
  skipSequence?: number,
): IGeneratorPeriod[] => {
  return Array.from({ length: count }, (_, index) => {
    const rawSequence = index + 1;
    const sequence =
      skipSequence !== undefined && rawSequence >= skipSequence
        ? rawSequence + 1
        : rawSequence;

    const startHour = 8 + sequence - 1;

    return {
      id: `period-${index + 1}`,
      name: `Period ${index + 1}`,
      sequence,
      kind: "LESSON",
      startTime: `${String(startHour).padStart(2, "0")}:00`,
      endTime: `${String(startHour + 1).padStart(2, "0")}:00`,
      isActive: true,
      periodScheduleId: "schedule-1",
    };
  });
};

/**
 * Creates a single mock period.
 *
 * When creating multiple periods, provide unique IDs explicitly.
 *
 * @param overrides - Partial fields to override on the default period.
 * @returns A complete IGeneratorPeriod fixture.
 */
export const makePeriod = (
  overrides: Partial<IGeneratorPeriod> = {},
): IGeneratorPeriod => ({
  id: "period-1",
  name: "Period 1",
  sequence: 1,
  kind: "LESSON",
  startTime: "08:00",
  endTime: "09:00",
  isActive: true,
  periodScheduleId: "schedule-1",
  ...overrides,
});
